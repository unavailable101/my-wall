import { createClient } from "@/utils/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { validateProfileDetails, type PostRow, type ProfileRow, type WallStorage } from "./model";

const profileColumns = "user_id,name,bio,lives_in,network,birthday,avatar_url,created_at";
const postColumns = "id,user_id,body,created_at,image_paths";
type RemoteProfile = Omit<ProfileRow, "info"> & { bio: string | null };
type RemotePost = PostRow & { author: RemoteProfile | null };

export const WALL_PROFILE_KEY = "my-wall-profile-id";
let client: SupabaseClient | undefined;

export function wallClient() {
  return client ??= createClient();
}

function profileFromRow(supabase: SupabaseClient, row: RemoteProfile): ProfileRow {
  const { bio, avatar_url, ...fields } = row;
  const avatarUrl = avatar_url && !/^https?:\/\//i.test(avatar_url)
    ? supabase.storage.from("avatars").getPublicUrl(avatar_url).data.publicUrl
    : avatar_url;
  return { ...fields, info: bio, avatar_url: avatarUrl };
}

export const supabaseWallStorage: WallStorage = {
  async readWall() {
    const supabase = wallClient();
    const owner = localStorage.getItem(WALL_PROFILE_KEY);
    const [postResult, profileResult] = await Promise.all([
      supabase.from("posts")
        .select(`${postColumns},author:profiles!posts_user_id_fkey(${profileColumns})`)
        .order("created_at", { ascending: false, nullsFirst: false })
        .order("id", { ascending: false })
        .overrideTypes<RemotePost[], { merge: false }>(),
      owner ? supabase.from("profiles").select(profileColumns).eq("user_id", owner).maybeSingle() : null,
    ]);
    if (postResult.error) throw postResult.error;
    if (profileResult?.error) throw profileResult.error;

    const profilesById: Partial<Record<string, ProfileRow>> = {};
    const posts = postResult.data.map(({ author, ...post }) => {
      if (author) profilesById[author.user_id] = profileFromRow(supabase, author);
      return post;
    });
    const profile = profileResult?.data ? profileFromRow(supabase, profileResult.data) : null;
    if (profile) profilesById[profile.user_id] = profile;

    const paths = [...new Set(posts.flatMap(({ image_paths }) => image_paths))];
    const images = supabase.storage.from("post-images");

    return {
      profile,
      publicSharingAgreedAt: null,
      profilesById,
      posts,
      imageUrlsByPath: Object.fromEntries(paths.map((path) => [
        path, /^https?:\/\//i.test(path) ? path : images.getPublicUrl(path).data.publicUrl,
      ])),
    };
  },

  async completeProfileSetup(input) {
    if (!input.agreesToPublicSharing) throw new Error("Agree to share your profile to continue.");
    const details = validateProfileDetails(input);
    const supabase = wallClient();
    const save = async () => {
      const userId = localStorage.getItem(WALL_PROFILE_KEY) ?? crypto.randomUUID();
      // Keep the same ID if the insert succeeds but the response is lost.
      localStorage.setItem(WALL_PROFILE_KEY, userId);
      const { info, ...fields } = details;
      const { error } = await supabase.from("profiles").insert({
        ...fields, user_id: userId, bio: info,
      });
      if (error && error.code !== "23505") throw new Error(error.message);
    };
    if (navigator.locks) {
      await navigator.locks.request(WALL_PROFILE_KEY, save);
    } else {
      await save();
    }
  },

  async saveWallAvatar(avatarUrl) {
    const supabase = wallClient();
    const owner = localStorage.getItem(WALL_PROFILE_KEY);
    if (!owner) throw new Error("Set up your profile before changing its photo.");
    const image = await fetch(avatarUrl).then((response) => response.blob());
    const path = `${owner}/${crypto.randomUUID()}`;
    const bucket = supabase.storage.from("avatars");
    const { data: uploaded, error: uploadError } = await bucket.upload(path, image);
    if (uploadError) throw new Error(uploadError.message);

    const { data, error } = await supabase.from("profiles")
      .update({ avatar_url: uploaded.path }).eq("user_id", owner).select("user_id").maybeSingle();
    if (error || !data) throw new Error("Supabase did not allow this profile photo update.");
  },

  async insertPost(input, photoUrls = []) {
    const supabase = wallClient();
    const bucket = supabase.storage.from("post-images");
    // Storage needs object names before the post exists. These names are independent of its ID.
    const uploadFolder = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    const paths: string[] = [];
    try {
      for (const photoUrl of photoUrls) {
        const image = await fetch(photoUrl).then((response) => response.blob());
        const path = `${uploadFolder}/${paths.length + 1}`;
        const { data, error } = await bucket.upload(path, image);
        if (error) throw new Error("Supabase did not allow the post photo upload. Try posting without a photo.");
        paths.push(data.path);
      }
      const { data, error } = await supabase.from("posts").insert({
        user_id: input.user_id, body: input.body, image_paths: paths,
      }).select(postColumns).single();
      if (error) throw new Error(error.message);
      return data as PostRow;
    } catch (error) {
      if (paths.length) await bucket.remove(paths);
      throw error;
    }
  },
};
