"use client";

import { useEffect, useRef, useState } from "react";
import { ProfileDialog } from "@/components/profile/profile-dialog";
import { ProfileHeading, ProfilePanel } from "@/components/profile/profile-panel";
import { ProfileSetup } from "@/components/profile/profile-setup";
import { Composer } from "@/components/wall/composer";
import { WallFeed } from "@/components/wall/feed";
import { ANONYMOUS_USER_ID, type PostDraft, type ProfileSetupInput, type WallSnapshot } from "@/lib/wall/model";
import { localWallStorage, WALL_CHANNEL } from "@/lib/wall/local-wall";

export function Wall() {
  const [wall, setWall] = useState<WallSnapshot>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [dialog, setDialog] = useState<"avatar" | "view" | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);
  const refreshWall = useRef<(() => Promise<WallSnapshot | undefined>) | null>(null);

  useEffect(() => {
    let latestRead = 0;
    const updates = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(WALL_CHANNEL);
    channel.current = updates;
    function refresh() {
      const read = ++latestRead;
      return localWallStorage.readWall().then((saved) => {
        if (read === latestRead) {
          setWall(saved);
          setError(false);
        }
        return saved;
      }).catch(() => {
        if (read === latestRead) setError(true);
        return undefined;
      }).finally(() => {
        if (read === latestRead) setLoading(false);
      });
    }
    refreshWall.current = refresh;
    void refresh();
    updates?.addEventListener("message", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      latestRead++;
      refreshWall.current = null;
      channel.current = null;
      updates?.close();
      window.removeEventListener("focus", refresh);
    };
  }, []);

  function notifySaved() {
    channel.current?.postMessage(null);
    return refreshWall.current?.();
  }

  const profile = wall?.profile;

  async function completeSetup(input: ProfileSetupInput) {
    await localWallStorage.completeProfileSetup(input);
    if (!await notifySaved()) {
      throw new Error("Your profile was saved, but the wall couldn’t open. Try again.");
    }
  }

  async function share(draft: PostDraft) {
    if (!profile) throw new Error("Set up your profile before posting.");
    const userId = draft.postAs === "anonymous"
      ? ANONYMOUS_USER_ID
      : profile.user_id;
    await localWallStorage.insertPost({ user_id: userId, body: draft.body || null }, draft.imageUrls);
    await notifySaved();
  }

  async function saveAvatar(avatarUrl: string) {
    await localWallStorage.saveWallAvatar(avatarUrl);
    await notifySaved();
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

  function openProfile(opener: HTMLElement) {
    openDialog("view", opener);
  }

  if (!wall) return <WallFeed loading={loading} error={error} openProfile={openProfile} />;
  if (!profile) return <ProfileSetup onSave={completeSetup} />;

  return (
    <div className="grid items-start gap-2 md:grid-cols-[252px_minmax(0,1fr)] md:gap-5">
      <ProfilePanel profile={profile} editAvatar={(opener) => openDialog("avatar", opener)} openProfile={openProfile} />
      <div className="min-w-0 space-y-4">
        <ProfileHeading name={profile.name} className="hidden md:block" openProfile={openProfile} />
        <Composer onShare={share} />
        <WallFeed wall={wall} loading={loading} error={error} openProfile={openProfile} />
      </div>

      {dialog && <ProfileDialog
        profile={profile}
        editingAvatar={dialog === "avatar"}
        close={() => setDialog(null)}
        restoreFocus={restoreFocus}
        onSave={saveAvatar}
      />}
    </div>
  );
}
