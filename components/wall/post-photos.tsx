"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function PostPhotos({ urls }: { urls: string[] }) {
  const [active, setActive] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const multiple = urls.length > 1;

  function move(step: number) {
    setActive((current) => current === null ? null : (current + step + urls.length) % urls.length);
  }

  return (
    <>
      <div className={cn("mt-2.5", multiple && "grid grid-cols-2 gap-2")}>
        {urls.map((url, index) => (
          <button
            key={index}
            type="button"
            aria-haspopup="dialog"
            aria-label={multiple ? `View photo ${index + 1} of ${urls.length}` : "View photo"}
            onClick={(event) => {
              opener.current = event.currentTarget;
              setActive(index);
            }}
            className="block max-w-full cursor-zoom-in border border-border bg-surface hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Image
              unoptimized
              src={url}
              alt=""
              width={900}
              height={600}
              className={multiple ? "block aspect-[4/3] w-full object-cover" : "block h-auto max-h-[34rem] w-auto max-w-full object-contain"}
            />
          </button>
        ))}
      </div>

      {active !== null && (
        <Dialog open onOpenChange={(open) => { if (!open) setActive(null); }}>
          <DialogContent
            className="max-w-4xl gap-3 p-3 sm:p-4"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              opener.current?.focus();
            }}
            onKeyDown={(event) => {
              if (!multiple || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
              event.preventDefault();
              move(event.key === "ArrowLeft" ? -1 : 1);
            }}
          >
            <DialogTitle>Photo</DialogTitle>
            <DialogDescription className="sr-only">Photo attached to a wall post</DialogDescription>
            <div className="relative h-[min(64dvh,42rem)] bg-surface">
              <Image unoptimized fill src={urls[active]} alt="Photo attached to this post" className="object-contain" />
            </div>
            {multiple && (
              <div className="flex items-center justify-between gap-2">
                <Button type="button" variant="outline" onClick={() => move(-1)}>Previous</Button>
                <span role="status" className="text-xs text-muted-foreground tabular-nums">{active + 1} / {urls.length}</span>
                <Button type="button" variant="outline" onClick={() => move(1)}>Next</Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
