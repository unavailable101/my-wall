# My Wall

My Wall is a shared feed for short messages and photos. Visitors can set up a profile and post under their name or as Anonymous. The browser keeps a local profile ID, and Supabase stores the profiles and posts. Supabase Realtime updates the feed as people post.

## Run locally

1. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for the existing My Wall Supabase project.
2. Run `npm install` and `npm run dev`, then open [localhost:3000](http://localhost:3000).

The app uses the project's public Data API, Storage buckets, and Realtime settings. Existing IndexedDB records stay in their original browsers.

Run `npm run lint` and `npm run build` before deploying.
