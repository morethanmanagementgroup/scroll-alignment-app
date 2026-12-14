-- ============================================================
-- SCROLL ALIGNMENT — Dec 14: campaign attribution + account deletion log
-- Additive only, safe to run more than once. Run after the four
-- earlier migrations. Rollback: see the bottom of this file.
-- ============================================================
begin;

-- Campaign attribution on orders (first-touch UTM values carried through checkout).
alter table public.orders add column if not exists utm_source   text;
alter table public.orders add column if not exists utm_medium   text;
alter table public.orders add column if not exists utm_campaign text;
alter table public.orders add column if not exists utm_content  text;
create index if not exists orders_utm_source_idx on public.orders (utm_source);

-- Record of self-serve account deletions (no personal data beyond a hashed email,
-- kept so support can confirm a deletion happened).
create table if not exists public.account_deletions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null,
  email_sha256  text,
  subscriptions_cancelled int not null default 0,
  deleted_at    timestamptz not null default now()
);
alter table public.account_deletions enable row level security;
revoke all on public.account_deletions from anon, authenticated;

commit;

-- Rollback (only if needed; drops the new columns and table):
-- alter table public.orders drop column if exists utm_source, drop column if exists utm_medium,
--   drop column if exists utm_campaign, drop column if exists utm_content;
-- drop table if exists public.account_deletions;
