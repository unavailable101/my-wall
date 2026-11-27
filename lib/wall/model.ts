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
export type PostAs = "anonymous" | "profile";

export type PostDraft = {
  body: string;
  postAs: PostAs;
  imageUrls?: string[];
};

export type FeedPost = PostDraft & {
  id: number;
  createdAt: string;
  // Single attachment on posts saved before multi-photo support.
  imageUrl?: string;
};

export type PublicProfile = {
  avatarUrl?: string;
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
