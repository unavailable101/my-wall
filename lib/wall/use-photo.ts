"use client";

import { useEffect, useRef, useState } from "react";
import { POST_PHOTO_LIMIT, validateImage, type PhotoKind } from "./model";

type SelectedPhoto = { file: File; url: string };

export function usePhotos(kind: PhotoKind) {
  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const selection = useRef<SelectedPhoto[]>([]);

  useEffect(() => () => {
    for (const photo of selection.current) URL.revokeObjectURL(photo.url);
    selection.current = [];
  }, []);

  function update(next: SelectedPhoto[]) {
    for (const photo of selection.current) {
      if (!next.includes(photo)) URL.revokeObjectURL(photo.url);
    }
    selection.current = next;
    setPhotos(next);
  }

  function select(files: FileList) {
    if (files.length === 0) return null;
    const existing = kind === "avatar" ? [] : selection.current;
    if (kind === "post" && existing.length + files.length > POST_PHOTO_LIMIT) {
      const remaining = POST_PHOTO_LIMIT - existing.length;
      return `You can attach up to ${POST_PHOTO_LIMIT} photos. Choose ${remaining} or fewer, or remove a photo first.`;
    }

    for (const file of files) {
      const issue = validateImage(file, kind);
      if (issue) return issue;
    }

    update([...existing, ...Array.from(files, (file) => ({ file, url: URL.createObjectURL(file) }))]);
    return null;
  }

  return {
    photos,
    select,
    remove: (url: string) => update(selection.current.filter((photo) => photo.url !== url)),
    clear: () => update([]),
  };
}
