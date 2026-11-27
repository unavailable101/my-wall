import { ProfileAvatar } from "@/components/profile/avatar";
import { cn } from "@/lib/utils";
import { WALL_OWNER_LOCATION, WALL_OWNER_NAME, type PublicProfile } from "@/lib/wall/model";

export function ProfileDetails() {
  return <p className="text-sm">Lives in <strong className="font-semibold">{WALL_OWNER_LOCATION}</strong></p>;
}

export function ProfileHeading({ openProfile, className }: {
  openProfile: (opener: HTMLElement) => void;
  className?: string;
}) {
  return (
    <h1 className={cn("text-[1.45rem] leading-tight font-bold tracking-[-0.025em] text-heading md:text-[1.65rem]", className)}>
      <button type="button" aria-haspopup="dialog" onClick={(event) => openProfile(event.currentTarget)} className="cursor-pointer text-left hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-md:min-h-11">
        {WALL_OWNER_NAME}
      </button>
    </h1>
  );
}

export function ProfilePanel({ profile, editAvatar, openProfile }: {
  profile: PublicProfile;
  editAvatar: (opener: HTMLElement) => void;
  openProfile: (opener: HTMLElement) => void;
}) {
  return (
    <aside aria-label="Wall profile" className="grid min-w-0 items-start gap-3.5">
      <div className="max-md:grid max-md:grid-cols-[clamp(5.5rem,26vw,8rem)_minmax(0,1fr)] max-md:items-center max-md:gap-x-3.5">
        <ProfileAvatar size={252} src={profile.avatarUrl} alt={`Profile picture of ${WALL_OWNER_NAME}`} className="w-full" />
        <div className="min-w-0 text-muted-foreground md:hidden">
          <ProfileHeading openProfile={openProfile} />
          <ProfileDetails />
        </div>
        <button type="button" aria-haspopup="dialog" onClick={(event) => editAvatar(event.currentTarget)} className="mt-0.5 min-h-9 cursor-pointer text-left text-xs font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-md:col-span-full max-md:min-h-11 max-md:w-fit">
          Change profile picture
        </button>
      </div>

      <section className="hidden border border-border bg-background md:block" aria-labelledby="information-heading">
        <h2 id="information-heading" className="section-bar">Information</h2>
        <div className="px-3.5 py-3 sm:px-4"><ProfileDetails /></div>
      </section>
    </aside>
  );
}
