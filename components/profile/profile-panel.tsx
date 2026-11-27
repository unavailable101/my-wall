import { ProfileAvatar } from "@/components/profile/avatar";
import { cn } from "@/lib/utils";
import type { ProfileRow } from "@/lib/wall/model";

const birthdayFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeZone: "UTC" });

export function ProfileDetails({ profile }: { profile: ProfileRow }) {
  const details = [
    ["Lives in", profile.lives_in],
    ["Network", profile.network],
    ["Birthday", profile.birthday && birthdayFormat.format(new Date(`${profile.birthday}T00:00:00Z`))],
    ["Bio", profile.info],
  ].filter(([, value]) => value);

  if (!details.length) return null;

  return (
    <dl className="space-y-2.5 text-sm">
      {details.map(([label, value]) => (
        <div key={label}>
          <dt className="font-semibold text-heading">{label}</dt>
          <dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ProfileHeading({ name, openProfile, className }: {
  name: string;
  openProfile: (opener: HTMLElement) => void;
  className?: string;
}) {
  return (
    <h1 className={cn("text-[1.45rem] leading-tight font-bold tracking-[-0.025em] text-heading md:text-[1.65rem]", className)}>
      <button type="button" aria-haspopup="dialog" onClick={(event) => openProfile(event.currentTarget)} className="cursor-pointer text-left [overflow-wrap:anywhere] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-md:min-h-11">
        {name}
      </button>
    </h1>
  );
}

export function ProfilePanel({ profile, editAvatar, openProfile }: {
  profile: ProfileRow;
  editAvatar: (opener: HTMLElement) => void;
  openProfile: (opener: HTMLElement) => void;
}) {
  return (
    <aside aria-label="Wall profile" className="grid min-w-0 items-start gap-3.5">
      <div className="max-md:grid max-md:grid-cols-[clamp(5.5rem,26vw,8rem)_minmax(0,1fr)] max-md:items-center max-md:gap-x-3.5">
        <ProfileAvatar size={252} src={profile.avatar_url} alt={`Profile picture of ${profile.name}`} className="w-full" />
        <div className="min-w-0 text-muted-foreground md:hidden">
          <ProfileHeading name={profile.name} openProfile={openProfile} />
          {profile.lives_in && <p className="text-sm [overflow-wrap:anywhere]">Lives in <strong className="font-semibold">{profile.lives_in}</strong></p>}
        </div>
        <button type="button" aria-haspopup="dialog" onClick={(event) => editAvatar(event.currentTarget)} className="mt-0.5 min-h-9 cursor-pointer text-left text-xs font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-md:col-span-full max-md:min-h-11 max-md:w-fit">
          Change profile picture
        </button>
      </div>

      {(profile.lives_in || profile.network || profile.birthday || profile.info) && (
        <section className="hidden border border-border bg-background md:block" aria-labelledby="information-heading">
          <h2 id="information-heading" className="section-bar">Information</h2>
          <div className="px-3.5 py-3 sm:px-4"><ProfileDetails profile={profile} /></div>
        </section>
      )}
    </aside>
  );
}
