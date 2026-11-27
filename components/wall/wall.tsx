"use client";

import { useEffect, useRef, useState } from "react";
import { ProfileDialog } from "@/components/profile/profile-dialog";
import { ProfilePanel } from "@/components/profile/profile-panel";
import { Composer } from "@/components/wall/composer";
import { WallFeed } from "@/components/wall/feed";
import { WALL_OWNER_NAME, type PostDraft } from "@/lib/wall/model";
import { accessWall, EMPTY_WALL, WALL_CHANNEL, type LocalWall } from "@/lib/wall/local-wall";

export function Wall() {
  const [wall, setWall] = useState(EMPTY_WALL);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [dialog, setDialog] = useState<"avatar" | "view" | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    let active = true;
    const updates = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(WALL_CHANNEL);
    channel.current = updates;
    function refresh() {
      void accessWall().then((saved) => {
        if (active) {
          setWall(saved);
          setError(false);
        }
      }).catch(() => {
        if (active) setError(true);
      }).finally(() => {
        if (active) setLoading(false);
      });
    }
    refresh();
    updates?.addEventListener("message", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      channel.current = null;
      updates?.close();
      window.removeEventListener("focus", refresh);
    };
  }, []);

  async function save(update: (previous: LocalWall) => LocalWall) {
    setWall(await accessWall(update));
    setError(false);
    channel.current?.postMessage(null);
  }

  function share(draft: PostDraft) {
    return save((previous) => ({ ...previous, posts: [{
      ...draft, id: (previous.posts[0]?.id ?? 0) + 1, createdAt: new Date().toISOString(),
    }, ...previous.posts] }));
  }

  function saveAvatar(avatarUrl: string) {
    return save((previous) => ({ ...previous, profile: { ...previous.profile, avatarUrl } }));
  }

  function openDialog(mode: "avatar" | "view", opener: HTMLElement) {
    trigger.current = opener;
    setDialog(mode);
  }

  function restoreFocus(event: Event) {
    if (!trigger.current) return;
    event.preventDefault();
    trigger.current.focus();
    trigger.current = null;
  }

  return (
    <div className="grid items-start gap-4 md:grid-cols-[252px_minmax(0,1fr)] md:gap-5">
      <ProfilePanel profile={wall.profile} editAvatar={(opener) => openDialog("avatar", opener)} />
      <div className="min-w-0 space-y-4">
        <h1 className="text-[1.65rem] leading-tight font-bold tracking-[-0.025em] text-heading">
          <button type="button" aria-haspopup="dialog" onClick={(event) => openDialog("view", event.currentTarget)} className="cursor-pointer text-left hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            {WALL_OWNER_NAME}
          </button>
        </h1>
        <Composer onShare={share} />
        <WallFeed posts={wall.posts} profile={wall.profile} loading={loading} error={error} openProfile={(opener) => openDialog("view", opener)} />
      </div>

      {dialog && <ProfileDialog
        profile={wall.profile}
        editingAvatar={dialog === "avatar"}
        close={() => setDialog(null)}
        restoreFocus={restoreFocus}
        onSave={saveAvatar}
      />}
    </div>
  );
}
