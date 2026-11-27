import { ProfileAvatar } from "@/components/profile/avatar";
import { WALL_OWNER_LOCATION, WALL_OWNER_NAME, type PublicProfile } from "@/lib/wall/model";

export function ProfileDetails() {
  return <p className="text-sm">Lives in <strong className="font-semibold">{WALL_OWNER_LOCATION}</strong></p>;
}

export function ProfilePanel({ profile, editAvatar }: {
  profile: PublicProfile;
  editAvatar: (opener: HTMLElement) => void;
}) {
  return (
    <aside aria-label="Wall profile" className="grid min-w-0 items-start gap-3.5 min-[380px]:max-md:grid-cols-[12rem_minmax(0,1fr)]">
      <div className="w-full max-w-48 md:max-w-none">
        <ProfileAvatar size={252} src={profile.avatarUrl} alt={`Profile picture of ${WALL_OWNER_NAME}`} className="w-full" />
        <button type="button" aria-haspopup="dialog" onClick={(event) => editAvatar(event.currentTarget)} className="mt-0.5 min-h-9 cursor-pointer text-left text-xs font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Change profile picture
        </button>
      </div>

      <section className="border border-border bg-background" aria-labelledby="information-heading">
        <h2 id="information-heading" className="section-bar">Information</h2>
        <div className="px-3.5 py-3 sm:px-4"><ProfileDetails /></div>
      </section>
    </aside>
  );
}
