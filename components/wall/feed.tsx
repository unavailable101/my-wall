"use client";

import { ProfileAvatar } from "@/components/profile/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { PostPhotos } from "@/components/wall/post-photos";
import { cn } from "@/lib/utils";
import type { LocalWall } from "@/lib/wall/local-wall";
import type { PostRow, ProfileRow } from "@/lib/wall/model";

const postDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function PostItem({ post, photos, profile, openProfile }: {
  post: PostRow;
  photos?: string[];
  profile?: ProfileRow;
  openProfile: (opener: HTMLElement) => void;
}) {
  return (
    <li className="flex min-w-0 gap-3 px-3.5 py-3.5 sm:px-4">
      <ProfileAvatar src={profile?.avatar_url} />
      <article className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          {profile ? (
            <button type="button" aria-haspopup="dialog" onClick={(event) => openProfile(event.currentTarget)} className="min-w-0 cursor-pointer text-left text-[0.925rem] font-bold break-words text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{profile.name}</button>
          ) : <p className="text-[0.925rem] font-bold text-heading">Anonymous</p>}
          {post.created_at && <time dateTime={post.created_at} className="text-xs whitespace-nowrap text-muted-foreground">{postDate.format(new Date(post.created_at))}</time>}
        </div>
        {post.body && <p className="mt-1.5 text-sm leading-[1.55] whitespace-pre-wrap [overflow-wrap:anywhere]">{post.body}</p>}
        {photos && photos.length > 0 && <PostPhotos urls={photos} />}
      </article>
    </li>
  );
}

function PostSkeletons() {
  return (
    <div role="status" aria-label="Loading wall posts" className="divide-y divide-border">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="flex gap-3 px-3.5 py-3.5 sm:px-4">
          <Skeleton className="size-10 shrink-0" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex justify-between gap-3">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className={cn("h-3", row % 2 ? "w-3/4" : "w-5/6")} />
            {row % 2 === 0 && <Skeleton className="h-3 w-1/2" />}
          </div>
        </div>
      ))}
    </div>
  );
}

export function WallFeed({ wall, loading, error, openProfile }: {
  wall?: LocalWall;
  loading: boolean;
  error: boolean;
  openProfile: (opener: HTMLElement) => void;
}) {
  return (
    <section aria-labelledby="posts-heading" className="border border-border bg-background">
      <div className="section-bar flex items-center justify-between gap-3">
        <h2 id="posts-heading">Wall posts</h2>
        <span className="text-xs font-medium text-muted-foreground">This browser</span>
      </div>

      {wall && wall.posts.length > 0 ? (
        <ol aria-label="Newest posts first" className="divide-y divide-border">
          {wall.posts.map((post) => (
            <PostItem
              key={post.id}
              post={post}
              photos={post.image_paths
                .map((path) => wall.imageUrlsByPath[path])
                .filter((url) => url !== undefined)}
              profile={post.user_id === wall.profile.user_id ? wall.profile : undefined}
              openProfile={openProfile}
            />
          ))}
        </ol>
      ) : loading ? <PostSkeletons /> : error ? (
        <p className="p-4 text-sm text-destructive" role="alert">Could not open the wall’s browser storage. Reload to try again.</p>
      ) : <p className="px-4 py-7 text-sm text-muted-foreground">Be the first to share something on the wall.</p>}
    </section>
  );
}
