# My Wall

A single-page wall for short messages and photos. Share as Niña Margarette or Anonymous. Posts and profile edits are saved in this browser and sync across its tabs.

## Run locally

1. Run `npm install`, then `npm run dev`.
2. Open [localhost:3000](http://localhost:3000).

Run `npm run lint` and `npm run build` before deploying.

## Future Supabase post integration

- Omit `id` when inserting a new row into `public.posts`. Supabase generates it with the existing `gen_random_uuid()` default. Use the returned database ID if the app needs it. IndexedDB generates its own ID for posts saved locally today.
- For an anonymous post, set `user_id` to the UUID of the seeded Anonymous row in `public.profiles`. Use the shared `ANONYMOUS_USER_ID` constant in `lib/wall/model.ts` so posting requires no profile lookup. Keep that UUID consistent when seeding another Supabase project.
- If deployments use different Anonymous UUIDs, configure `NEXT_PUBLIC_ANONYMOUS_USER_ID` per build when the browser needs it, or `ANONYMOUS_USER_ID` on the server when the server assigns the author. The UUID identifies the shared author and grants no access by itself.
