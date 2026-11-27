"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

const DEFAULT_AVATAR = "/avatars/default.png";

export function ProfileAvatar({ src, size = 40, alt = "", className }: {
  src?: string | null;
  size?: number;
  alt?: string;
  className?: string;
}) {
  return (
    <Image
      unoptimized
      src={src || DEFAULT_AVATAR}
      alt={alt}
      width={size}
      height={size}
      className={cn("block aspect-square h-auto shrink-0 self-start border border-border bg-accent object-cover", className)}
      onError={({ currentTarget }) => {
        if (!currentTarget.src.endsWith(DEFAULT_AVATAR)) currentTarget.src = DEFAULT_AVATAR;
      }}
    />
  );
}
