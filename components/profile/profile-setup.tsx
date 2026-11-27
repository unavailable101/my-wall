"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PROFILE_BIO_LIMIT, PROFILE_NAME_LIMIT, type ProfileSetupInput } from "@/lib/wall/model";

const inputClass = "min-h-11 w-full min-w-0 rounded-[3px] border border-input bg-background px-3 py-2 text-base text-foreground focus-visible:border-ring focus-visible:outline-1 focus-visible:outline-ring sm:text-sm";
const labelClass = "grid min-w-0 gap-1.5 text-sm font-semibold text-heading";

export function ProfileSetup({ onSave }: { onSave: (input: ProfileSetupInput) => Promise<void> }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;

    const data = new FormData(event.currentTarget);
    pending.current = true;
    setSaving(true);
    setError(null);

    try {
      await onSave({
        name: String(data.get("name") ?? ""),
        lives_in: String(data.get("lives_in") ?? ""),
        network: String(data.get("network") ?? ""),
        birthday: String(data.get("birthday") ?? ""),
        info: String(data.get("info") ?? ""),
        agreesToPublicSharing: data.has("public_sharing"),
      });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Your profile could not be saved. Try again.");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="setup-heading" className="mx-auto max-w-xl border border-border bg-background">
      <div className="section-bar">
        <h1 id="setup-heading" className="text-base">Set up your wall profile</h1>
      </div>
      <form onSubmit={save} className="space-y-5 p-4 sm:p-6">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Your profile is saved in this browser. You can change your photo later. Your name and details are read-only after setup.
        </p>

        <fieldset disabled={saving} className="min-w-0 space-y-4 disabled:opacity-70">
          <label className={labelClass}>
            <span>Name <span className="font-normal text-muted-foreground">(required)</span></span>
            <input name="name" required autoComplete="name" aria-describedby="name-limit" className={inputClass} />
            <span id="name-limit" className="text-xs font-normal text-muted-foreground">Up to {PROFILE_NAME_LIMIT} characters</span>
          </label>

          <fieldset className="min-w-0 space-y-3 border-t border-border pt-4">
            <legend className="pr-2 text-sm font-semibold text-heading">Optional information</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                Lives in
                <input name="lives_in" className={inputClass} />
              </label>
              <label className={labelClass}>
                Network
                <input name="network" className={inputClass} />
              </label>
            </div>
            <label className={labelClass}>
              Birthday
              <input name="birthday" type="date" autoComplete="bday" className={inputClass} />
            </label>
            <label className={labelClass}>
              Bio
              <Textarea name="info" rows={3} aria-describedby="bio-limit" className="resize-y font-normal" />
              <span id="bio-limit" className="text-xs font-normal text-muted-foreground">Up to {PROFILE_BIO_LIMIT} characters</span>
            </label>
          </fieldset>

          <label className="flex min-h-11 cursor-pointer items-start gap-3 border border-border bg-surface px-3 py-2.5 text-sm leading-relaxed">
            <input name="public_sharing" type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" />
            <span>I agree that other users may see my name and profile details if shared profiles become available.</span>
          </label>
        </fieldset>

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end">
          <Button type="submit" disabled={saving} className="min-h-11 w-full sm:w-auto">
            {saving ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </form>
    </section>
  );
}
