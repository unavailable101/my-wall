"use client";

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { readPhoto } from "@/lib/wall/local-wall";
import { ACCEPTED_IMAGES, countCharacters, POST_LIMIT, POST_PHOTO_LIMIT, type PostDraft } from "@/lib/wall/model";
import { usePhotos } from "@/lib/wall/use-photo";

export function Composer({ onShare }: { onShare: (draft: PostDraft) => Promise<void> }) {
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const pending = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const { photos, select, remove, clear } = usePhotos("post");
  const length = countCharacters(body);
  const canShare = Boolean(body.trim() || photos.length) && length <= POST_LIMIT;

  async function share(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !canShare) return;

    pending.current = true;
    setSharing(true);
    setError(null);
    try {
      await onShare({
        body: body.trim(),
        postAs: anonymous ? "anonymous" : "profile",
        imageUrls: await Promise.all(photos.map(({ file }) => readPhoto(file))),
      });
      setBody("");
      clear();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Your post could not be shared.");
    } finally {
      pending.current = false;
      setSharing(false);
    }
  }

  return (
    <section aria-labelledby="composer-heading" className="border border-border bg-background">
      <h2 id="composer-heading" className="section-bar">Write on the wall</h2>
      <form onSubmit={share}>
        <div className="space-y-3 px-3.5 pt-3.5 pb-3 max-md:space-y-2 sm:px-4">
          <label htmlFor="post-message" className="sr-only">Message</label>
          <Textarea
            id="post-message"
            rows={3}
            className="min-h-[88px] resize-y"
            placeholder="What’s on your mind?"
            aria-describedby="post-count"
            disabled={sharing}
            value={body}
            onChange={(event) => {
              const next = Array.from(event.target.value).slice(0, POST_LIMIT).join("");
              if (next !== body) {
                setBody(next);
                setError(null);
              }
            }}
          />
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-2">
              <Button type="button" variant="ghost" className="min-h-8 px-1.5 text-xs max-md:min-h-11" aria-describedby="photo-count" disabled={sharing || photos.length >= POST_PHOTO_LIMIT} onClick={() => fileInput.current?.click()}>
                <ImagePlus aria-hidden /> Add photos
              </Button>
              <span id="photo-count" className="text-xs text-muted-foreground tabular-nums" role="status">{photos.length} / {POST_PHOTO_LIMIT} photos</span>
            </div>
            <input ref={fileInput} type="file" multiple accept={ACCEPTED_IMAGES} aria-label="Post photos" hidden onChange={(event) => {
              if (event.target.files?.length) setError(select(event.target.files));
              event.target.value = "";
            }} />
            <span id="post-count" className={cn("text-xs font-medium text-muted-foreground tabular-nums", length === POST_LIMIT && "text-primary")}>
              {length} / {POST_LIMIT}<span className="sr-only"> characters</span>
            </span>
          </div>
          {photos.length > 0 && (
            <ul aria-label="Attached photos" className="grid gap-2 sm:grid-cols-2">
              {photos.map(({ file, url }) => (
                <li key={url} className="flex min-w-0 items-center gap-2 border border-border bg-surface p-1.5">
                  <Image unoptimized src={url} width={44} height={44} alt="" className="size-11 shrink-0 border border-border object-cover" />
                  <p className="min-w-0 flex-1 truncate text-xs" title={file.name}>{file.name}</p>
                  <Button type="button" variant="ghost" aria-label={`Remove ${file.name}`} className="size-9 shrink-0 p-0 max-md:size-11" disabled={sharing} onClick={() => { remove(url); setError(null); }}>
                    <X aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border bg-surface px-3.5 py-2.5 sm:px-4">
          <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm font-semibold text-heading has-disabled:cursor-default has-disabled:opacity-60 max-md:min-h-11">
            <input
              type="checkbox"
              checked={anonymous}
              disabled={sharing}
              onChange={(event) => setAnonymous(event.target.checked)}
              className="size-4 shrink-0 cursor-inherit accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            Post anonymously
          </label>
          <Button type="submit" className="min-w-20 max-md:min-h-11" disabled={!canShare || sharing}>{sharing ? "Sharing…" : "Share"}</Button>
        </div>
      </form>
    </section>
  );
}
