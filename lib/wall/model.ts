export const POST_LIMIT = 280;
export const ACCEPTED_IMAGES = "image/jpeg,image/png,image/webp";
export const POST_PHOTO_LIMIT = 4;
const PHOTO_LIMITS = {
  post: 4 * 1024 * 1024,
  avatar: 2 * 1024 * 1024,
} as const;
export type PhotoKind = keyof typeof PHOTO_LIMITS;
export const PROFILE_NAME_LIMIT = 50;
export const PROFILE_BIO_LIMIT = 200;
// Use this UUID when seeding the shared Anonymous author in Postgres.
export const ANONYMOUS_USER_ID = "e54796d6-f6f6-4eb1-8f06-c3e5f40d4842";
export type PostAs = "anonymous" | "profile";

export type PostDraft = {
  body: string;
  postAs: PostAs;
  imageUrls?: string[];
};

export type PostRow = {
  id: string;
  user_id: string | null;
  body: string | null;
  created_at: string | null;
  image_paths: string[];
};

// The primary key, timestamp, and image paths have defaults.
export type PostInsert = Partial<PostRow>;

export type ProfileRow = {
  user_id: string;
  name: string;
  info: string | null;
  lives_in: string | null;
  network: string | null;
  birthday: string | null;
  avatar_url: string | null;
  created_at: string | null;
};

export type ProfileDetailsInput = Pick<ProfileRow, "name" | "info" | "lives_in" | "network" | "birthday">;

export type ProfileSetupInput = ProfileDetailsInput & {
  agreesToPublicSharing: boolean;
};

export type WallSnapshot = {
  profile: ProfileRow | null;
  publicSharingAgreedAt: string | null;
  profilesById?: Partial<Record<string, ProfileRow>>;
  posts: PostRow[];
  imageUrlsByPath: Partial<Record<string, string>>;
};

export type WallStorage = {
  readWall(): Promise<WallSnapshot>;
  completeProfileSetup(input: ProfileSetupInput): Promise<void>;
  saveWallAvatar(avatarUrl: string): Promise<void>;
  insertPost(input: Omit<PostInsert, "image_paths">, photoUrls?: string[]): Promise<PostRow>;
};

export function countCharacters(value: string) {
  return Array.from(value).length;
}

export function validateProfileDetails(input: ProfileDetailsInput): ProfileDetailsInput {
  const name = input.name.trim();
  const info = input.info?.trim() || null;
  const lives_in = input.lives_in?.trim() || null;
  const network = input.network?.trim() || null;
  const birthday = input.birthday?.trim() || null;

  if (!name || countCharacters(name) > PROFILE_NAME_LIMIT) {
    throw new Error(`Enter a name between 1 and ${PROFILE_NAME_LIMIT} characters.`);
  }
  if (info && countCharacters(info) > PROFILE_BIO_LIMIT) {
    throw new Error(`Keep your bio to ${PROFILE_BIO_LIMIT} characters or less.`);
  }
  if ([name, info, lives_in, network].some((field) => field?.includes("\0"))) {
    throw new Error("Remove invalid characters from your profile details.");
  }
  if (birthday) {
    const date = new Date(`${birthday}T00:00:00Z`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(birthday) ||
      birthday.startsWith("0000-") ||
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== birthday
    ) {
      throw new Error("Enter a valid birthday.");
    }
  }

  return { name, info, lives_in, network, birthday };
}

export function validateImage(file: File, kind: PhotoKind) {
  if (!file.size || !ACCEPTED_IMAGES.split(",").includes(file.type)) {
    return "Choose a JPEG, PNG, or WebP photo.";
  }

  const limit = PHOTO_LIMITS[kind];
  if (file.size > limit) {
    return `Choose a photo of ${limit / (1024 * 1024)} MB or smaller.`;
  }

  return null;
}
