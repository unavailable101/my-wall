import {
  ANONYMOUS_USER_ID, countCharacters, POST_LIMIT, POST_PHOTO_LIMIT, validateProfileDetails,
  type PostDraft, type PostInsert, type PostRow, type ProfileRow, type ProfileSetupInput,
  type WallSnapshot, type WallStorage,
} from "./model";

type PendingProfile = Pick<ProfileRow, "user_id" | "avatar_url">;
type WallDetails =
  | { profile: PendingProfile; profileSetup?: never }
  | { profile: ProfileRow; profileSetup: { publicSharingAgreedAt: string | null } };

type PostImage = { path: string; dataUrl: string };

type LegacyPostRow = Omit<PostRow, "image_paths">;
type LegacyWallDetails = {
  profile: PendingProfile;
  photoUrlsByPostId: Partial<Record<string, string[]>>;
};

type LegacyWallV1 = {
  posts: (PostDraft & { createdAt: string; imageUrl?: string })[];
  profile: { avatarUrl?: string };
};

export const WALL_CHANNEL = "my-wall-updates";
const POST_IMAGES_STORE = "post-images";

function createPendingProfile(avatarUrl: string | null = null): PendingProfile {
  return { user_id: crypto.randomUUID(), avatar_url: avatarUrl };
}

function migrateLegacyWall(previous?: LegacyWallV1): LegacyWallDetails & { posts: LegacyPostRow[] } {
  const profile = createPendingProfile(previous?.profile.avatarUrl);
  const photoUrlsByPostId: LegacyWallDetails["photoUrlsByPostId"] = {};
  const posts = (previous?.posts ?? []).map((post): LegacyPostRow => {
    const id = crypto.randomUUID();
    const photos = post.imageUrls ?? (post.imageUrl ? [post.imageUrl] : []);
    if (photos.length) photoUrlsByPostId[id] = photos;

    return {
      id,
      user_id: post.postAs === "anonymous" ? ANONYMOUS_USER_ID : profile.user_id,
      body: post.body || null,
      created_at: post.createdAt,
    };
  });

  return { posts, profile, photoUrlsByPostId };
}

function createPostImages(dataUrls: string[]): PostImage[] {
  if (!dataUrls.length) return [];
  const batchId = crypto.randomUUID();
  return dataUrls.map((dataUrl, index) => ({
    path: `${batchId}/${String(index + 1).padStart(2, "0")}`,
    dataUrl,
  }));
}

function openWall() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("my-wall", 4);
    request.onupgradeneeded = ({ oldVersion }) => {
      const database = request.result;
      const transaction = request.transaction!;
      const posts = oldVersion < 3
        ? database.createObjectStore("posts", { keyPath: "id" })
        : transaction.objectStore("posts");
      const images = database.createObjectStore(POST_IMAGES_STORE, { keyPath: "path" });
      if (oldVersion === 0) {
        database.createObjectStore("wall").put({ profile: createPendingProfile() }, "current");
        return;
      }

      const store = transaction.objectStore("wall");
      const saved = store.get("current");
      function migratePosts(previousPosts: LegacyPostRow[], { profile, photoUrlsByPostId }: LegacyWallDetails) {
        for (const post of previousPosts) {
          const attachments = createPostImages(photoUrlsByPostId[post.id] ?? []);
          for (const image of attachments) images.add(image);
          posts.put({ ...post, image_paths: attachments.map(({ path }) => path) });
        }
        store.put({ profile }, "current");
      }

      saved.onsuccess = () => {
        if (oldVersion === 3) {
          const details: LegacyWallDetails = saved.result ?? migrateLegacyWall();
          const previous = posts.getAll();
          previous.onsuccess = () => migratePosts(previous.result, details);
        } else {
          const previous = oldVersion === 2 && saved.result
            ? saved.result as LegacyWallDetails & { posts: LegacyPostRow[] }
            : migrateLegacyWall(saved.result);
          migratePosts(previous.posts, previous);
        }
      };
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
}

async function transact<T>(
  stores: string[],
  mode: IDBTransactionMode,
  run: (transaction: IDBTransaction, setResult: (result: T) => void) => void,
) {
  const database = await openWall();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(stores, mode);
      let result: T;
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(transaction.error ?? new Error("Browser storage is unavailable or full."));
      run(transaction, (value) => { result = value; });
    });
  } finally {
    database.close();
  }
}

function readWall() {
  return transact<WallSnapshot>(["posts", "wall", POST_IMAGES_STORE], "readonly", (transaction, setResult) => {
    const rows = transaction.objectStore("posts").getAll();
    const details = transaction.objectStore("wall").get("current");
    const images = transaction.objectStore(POST_IMAGES_STORE).getAll();
    images.onsuccess = () => {
      const posts = (rows.result as PostRow[]).sort((left, right) => {
        const leftTime = left.created_at === null ? -Infinity : Date.parse(left.created_at);
        const rightTime = right.created_at === null ? -Infinity : Date.parse(right.created_at);
        return rightTime - leftTime || right.id.localeCompare(left.id);
      });
      const imageUrlsByPath = Object.fromEntries(
        (images.result as PostImage[]).map(({ path, dataUrl }) => [path, dataUrl]),
      );
      const saved = details.result as WallDetails | undefined;
      setResult({
        profile: saved?.profileSetup ? saved.profile : null,
        publicSharingAgreedAt: saved?.profileSetup?.publicSharingAgreedAt ?? null,
        posts,
        imageUrlsByPath,
      });
    };
  });
}

async function insertPost(input: Omit<PostInsert, "image_paths">, photoUrls: string[] = []) {
  if (photoUrls.length > POST_PHOTO_LIMIT) {
    throw new Error(`Posts can have up to ${POST_PHOTO_LIMIT} photos.`);
  }
  const attachments = createPostImages(photoUrls);
  const post: PostRow = {
    id: input.id ?? crypto.randomUUID(),
    user_id: input.user_id ?? null,
    body: input.body ?? null,
    created_at: input.created_at === undefined ? new Date().toISOString() : input.created_at,
    image_paths: attachments.map(({ path }) => path),
  };
  if (post.body !== null && countCharacters(post.body) > POST_LIMIT) {
    throw new Error(`Messages must be ${POST_LIMIT} characters or less.`);
  }
  if (post.created_at !== null && !Number.isFinite(Date.parse(post.created_at))) {
    throw new Error("The post timestamp is invalid.");
  }

  const stores = attachments.length ? ["posts", POST_IMAGES_STORE] : ["posts"];
  return transact<PostRow>(stores, "readwrite", (transaction, setResult) => {
    transaction.objectStore("posts").add(post);
    if (attachments.length) {
      const images = transaction.objectStore(POST_IMAGES_STORE);
      for (const image of attachments) images.add(image);
    }
    setResult(post);
  });
}

async function completeProfileSetup(input: ProfileSetupInput) {
  const details = validateProfileDetails(input);
  return transact<void>(["wall"], "readwrite", (transaction) => {
    const store = transaction.objectStore("wall");
    const request = store.get("current");
    request.onsuccess = () => {
      const saved = request.result as WallDetails | undefined;
      // The read and write share a transaction so the first successful tab wins.
      if (saved?.profileSetup) return;

      const createdAt = new Date().toISOString();
      const completed: WallDetails = {
        profile: { ...(saved?.profile ?? createPendingProfile()), ...details, created_at: createdAt },
        profileSetup: { publicSharingAgreedAt: input.agreesToPublicSharing ? createdAt : null },
      };
      store.put(completed, "current");
    };
  });
}

function saveWallAvatar(avatarUrl: string) {
  return transact<void>(["wall"], "readwrite", (transaction) => {
    const store = transaction.objectStore("wall");
    const request = store.get("current");
    request.onsuccess = () => {
      const saved = request.result as WallDetails | undefined;
      if (!saved?.profileSetup) {
        transaction.abort();
        return;
      }
      store.put({ ...saved, profile: { ...saved.profile, avatar_url: avatarUrl } }, "current");
    };
  });
}

export const localWallStorage: WallStorage = {
  readWall,
  completeProfileSetup,
  saveWallAvatar,
  insertPost,
};

export function readPhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The photo could not be read."));
    reader.readAsDataURL(file);
  });
}
