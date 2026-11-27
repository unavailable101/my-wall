# My Wall

A single-page wall for short messages and photos. Set up a profile once, then share under your name or as Anonymous. IndexedDB stores the profile and posts in this browser and keeps open tabs in sync. After setup, only the profile picture can be changed.

## Run locally

1. Run `npm install`, then `npm run dev`.
2. Open [localhost:3000](http://localhost:3000).

Run `npm run lint` and `npm run build` before deploying.

## Future Supabase integration

- Apply [the profile schema update](supabase/profile-details.sql) to a project that already has `public.profiles`. The nullable `lives_in`, `network`, and `birthday` columns match the local profile row. Bio maps to `info`.
- Implement the `WallStorage` contract in `lib/wall/model.ts` when switching storage. Import a profile only when its browser record has `publicSharingAgreedAt`. Keep that consent record separate from the public profile.
- Establish write ownership before enabling remote writes. Preserve the one-time profile insert and limit subsequent owner updates to the avatar. Upload local avatar data to storage and write its resulting URL to `avatar_url`.
- Import profiles before their named posts because of the author foreign key. Store the remote profile ID against its local UUID and reuse that mapping on retries. Keep posts with no publication consent local unless the author explicitly chooses to publish them anonymously.

- Omit `id` for new remote posts to use the existing `gen_random_uuid()` default. For an IndexedDB import, use the existing post UUID to make retries safe.
- For an anonymous post, set `user_id` to the UUID of the seeded Anonymous row in `public.profiles`. Use the shared `ANONYMOUS_USER_ID` constant in `lib/wall/model.ts` so posting requires no profile lookup. Keep that UUID consistent when seeding another Supabase project.
- If deployments use different Anonymous UUIDs, configure `NEXT_PUBLIC_ANONYMOUS_USER_ID` per build when the browser needs it, or `ANONYMOUS_USER_ID` on the server when the server assigns the author. The UUID identifies the shared author and grants no access by itself.
