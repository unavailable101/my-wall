"use client";

import { useRef, useState, type FormEvent } from "react";
import { ProfileAvatar } from "@/components/profile/avatar";
import { ProfileDetails } from "@/components/profile/profile-panel";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { readPhoto } from "@/lib/wall/read-photo";
import { ACCEPTED_IMAGES, type ProfileRow } from "@/lib/wall/model";
import { usePhotos } from "@/lib/wall/use-photo";

export function ProfileDialog({ profile, editingAvatar, close, restoreFocus, onSave }: {
  profile: ProfileRow;
  editingAvatar: boolean;
  close: () => void;
  restoreFocus: (event: Event) => void;
  onSave: (avatarUrl: string) => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { photos: [selection], select } = usePhotos("avatar");
  const pending = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !selection) return;

    pending.current = true;
    setSaving(true);
    setError(null);

    try {
      await onSave(await readPhoto(selection.file));
      close();
    } catch (error) {
      setError(error instanceof Error ? error.message : "The profile picture could not be saved.");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !pending.current) close(); }}>
      <DialogContent className={editingAvatar ? undefined : "sm:max-w-lg"} onCloseAutoFocus={restoreFocus}>
        <DialogTitle className="[overflow-wrap:anywhere]">{editingAvatar ? "Change profile picture" : profile.name}</DialogTitle>
        <DialogDescription className={editingAvatar ? undefined : "sr-only"}>{editingAvatar ? "People on the wall will see your new photo." : "Wall profile"}</DialogDescription>
        {editingAvatar ? (
          <form onSubmit={save} className="space-y-4">
            <fieldset disabled={saving} className="flex flex-wrap items-center gap-3.5">
              <ProfileAvatar size={144} src={selection?.url ?? profile.avatar_url} alt="Square profile picture preview" />
              <div className="space-y-2">
                <Button type="button" variant="outline" onClick={() => fileInput.current?.click()}>Choose photo</Button>
                <p className="text-xs text-muted-foreground">JPEG, PNG, or WebP · up to 2 MB</p>
              </div>
              <input ref={fileInput} type="file" accept={ACCEPTED_IMAGES} aria-label="Profile photo" hidden onChange={(event) => {
                if (event.target.files?.length) setError(select(event.target.files));
                event.target.value = "";
              }} />
            </fieldset>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={close} disabled={saving}>Cancel</Button>
              <Button type="submit" disabled={saving || !selection}>{saving ? "Saving…" : "Save changes"}</Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-start sm:gap-5 sm:text-left">
            <ProfileAvatar
              size={272}
              src={profile.avatar_url}
              alt={`Profile picture of ${profile.name}`}
              className="w-full max-w-[min(17rem,52dvh)] self-center sm:self-start"
            />
            <div className="min-w-0 sm:pt-1"><ProfileDetails profile={profile} /></div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
