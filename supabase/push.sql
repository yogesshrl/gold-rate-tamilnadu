-- Tables for the gold rate app's daily push notification (run once in the SQL editor).
-- Only Edge Functions (server key) read or write them: row level security is on with no
-- policies, so the public anon key cannot see the tokens.

create table if not exists public.gold_push_tokens (
  token text primary key,
  lang text not null default 'ta' check (lang in ('ta', 'en')),
  updated_at timestamptz not null default now()
);
alter table public.gold_push_tokens enable row level security;

-- One row per day once the notification has gone out, so it is never sent twice.
create table if not exists public.gold_push_log (
  date date primary key,
  sent integer,
  created_at timestamptz not null default now()
);
alter table public.gold_push_log enable row level security;
