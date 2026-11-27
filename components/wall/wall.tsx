"use client";

import { useEffect, useRef, useState } from "react";
import { ProfileDialog } from "@/components/profile/profile-dialog";
import { ProfileHeading, ProfilePanel } from "@/components/profile/profile-panel";
import { ProfileSetup } from "@/components/profile/profile-setup";
import { Composer } from "@/components/wall/composer";
import { WallFeed } from "@/components/wall/feed";
import { ANONYMOUS_USER_ID, type PostDraft, type ProfileRow, type ProfileSetupInput, type WallSnapshot } from "@/lib/wall/model";
import { supabaseWallStorage, wallClient, WALL_PROFILE_KEY } from "@/lib/wall/supabase-wall";

export function Wall() {
  const [wall, setWall] = useState<WallSnapshot>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [dialog, setDialog] = useState<{ mode: "avatar" | "view"; profile: ProfileRow } | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const refreshWall = useRef<(() => Promise<WallSnapshot | undefined>) | null>(null);

  useEffect(() => {
    let latestRead = 0;
    let active = true;
    async function refresh() {
      if (!active) return;
      const read = ++latestRead;
      return supabaseWallStorage.readWall().then((saved) => {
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
    const realtime = subscribeToWall(refresh);
    function profileChanged(event: StorageEvent) {
      if (event.key === WALL_PROFILE_KEY || event.key === null) void refresh();
    }
    window.addEventListener("storage", profileChanged);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      latestRead++;
      refreshWall.current = null;
      realtime?.();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", profileChanged);
    };
  }, []);

  function notifySaved() {
    return refreshWall.current?.();
  }

  const profile = wall?.profile;

  async function completeSetup(input: ProfileSetupInput) {
    await supabaseWallStorage.completeProfileSetup(input);
    if (!await notifySaved()) {
      throw new Error("Your profile was saved, but the wall couldn’t open. Try again.");
    }
  }

  async function share(draft: PostDraft) {
    if (!profile) throw new Error("Set up your profile before posting.");
    const userId = draft.postAs === "anonymous"
      ? ANONYMOUS_USER_ID
      : profile.user_id;
    await supabaseWallStorage.insertPost({ user_id: userId, body: draft.body || null }, draft.imageUrls);
    await notifySaved();
  }

  async function saveAvatar(avatarUrl: string) {
    await supabaseWallStorage.saveWallAvatar(avatarUrl);
    await notifySaved();
  }

  function openDialog(mode: "avatar" | "view", selectedProfile: ProfileRow, opener: HTMLElement) {
    trigger.current = opener;
    setDialog({ mode, profile: selectedProfile });
  }

  function restoreFocus(event: Event) {
    if (!trigger.current) return;
    event.preventDefault();
    trigger.current.focus();
    trigger.current = null;
  }

  function openProfile(opener: HTMLElement) {
    if (profile) openDialog("view", profile, opener);
  }

  const feed = <WallFeed wall={wall} loading={loading} error={error} openProfile={(author, opener) => openDialog("view", author, opener)} />;
  const profileDialog = dialog && <ProfileDialog
    profile={wall?.profilesById?.[dialog.profile.user_id] ?? dialog.profile}
    editingAvatar={dialog.mode === "avatar"}
    close={() => setDialog(null)}
    restoreFocus={restoreFocus}
    onSave={saveAvatar}
  />;

  if (!wall) return feed;
  if (!profile) return <ProfileSetup onSave={completeSetup} />;

  return (
    <div className="grid items-start gap-2 md:grid-cols-[252px_minmax(0,1fr)] md:gap-5">
      <ProfilePanel profile={profile} editAvatar={(opener) => openDialog("avatar", profile, opener)} openProfile={openProfile} />
      <div className="min-w-0 space-y-4">
        <ProfileHeading name={profile.name} className="hidden md:block" openProfile={openProfile} />
        <Composer onShare={share} />
        {feed}
      </div>

      {profileDialog}
    </div>
  );
}

function subscribeToWall(refresh: () => void) {
  try {
    const supabase = wallClient();
    const updates = supabase.channel(`shared-wall-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, refresh)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") refresh();
      });
    return () => {
      void supabase.removeChannel(updates);
    };
  } catch {
    // The initial read reports configuration or connection errors.
  }
}
