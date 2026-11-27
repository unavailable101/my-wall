-- Apply to an existing My Wall Supabase schema before adding a remote adapter.
alter table public.profiles
  add column if not exists lives_in text,
  add column if not exists network text,
  add column if not exists birthday date;
