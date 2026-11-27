import type { FeedPost, PublicProfile } from "./model";

export type LocalWall = { posts: FeedPost[]; profile: PublicProfile };
export const EMPTY_WALL: LocalWall = { posts: [], profile: {} };
export const WALL_CHANNEL = "my-wall-updates";

export async function accessWall(update?: (wall: LocalWall) => LocalWall) {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("my-wall", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("wall");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  try {
    return await new Promise<LocalWall>((resolve, reject) => {
      const transaction = database.transaction("wall", update ? "readwrite" : "readonly");
      const store = transaction.objectStore("wall");
      const request = store.get("current");
      let wall: LocalWall;

      request.onsuccess = () => {
        wall = request.result ?? EMPTY_WALL;
        if (update) {
          wall = update(wall);
          store.put(wall, "current");
        }
      };
      transaction.oncomplete = () => resolve(wall);
      transaction.onabort = () => reject(new Error("Browser storage is unavailable or full."));
    });
  } finally {
    database.close();
  }
}

export function readPhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The photo could not be read."));
    reader.readAsDataURL(file);
  });
}
