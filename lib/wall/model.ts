export const POST_LIMIT = 280;
export const ACCEPTED_IMAGES = "image/jpeg,image/png,image/webp";
export const POST_PHOTO_LIMIT = 4;
const PHOTO_LIMITS = {
  post: 4 * 1024 * 1024,
  avatar: 2 * 1024 * 1024,
} as const;
export type PhotoKind = keyof typeof PHOTO_LIMITS;
export const WALL_OWNER_NAME = "Niña Margarette";
export const WALL_OWNER_LOCATION = "Cebu, Philippines";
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
  avatar_url: string | null;
  created_at: string | null;
};

export function countCharacters(value: string) {
  return Array.from(value).length;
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
