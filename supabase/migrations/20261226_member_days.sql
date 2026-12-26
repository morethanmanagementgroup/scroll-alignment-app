-- ============================================================
-- SCROLL ALIGNMENT — Member days (journal, check-ins, rituals)
--
-- ADDITIVE. No rows are changed or deleted. Safe to run more than once.
--
-- Why: journal sessions, check-ins and ritual ticks were kept only in the
-- member's browser, and signing out erased them. Each member day now has
-- one row here, written by /api/me/days.
--
--   1. Creates public.member_days (one row per member per day).
--      Row-level security is ON with no browser policies: only server
--      routes (service role) read or write it. Rows are deleted with the
--      login (account deletion).
--   2. Adds the user_profiles columns the app already writes when they are
--      missing. Production has them; the Preview baseline did not, so
--      every profile save failed there.
--
-- `entry` holds private journal text. Never show it in admin tools; use
-- day / lit / energy / updated_at for counts.
-- ============================================================

begin;

create table if not exists public.member_days (
  user_id     uuid not null references auth.users(id) on delete cascade,
  day         date not null,
  energy      smallint check (energy between 1 and 5),
  lit         boolean not null default false,
  entry       jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (user_id, day)
);
create index if not exists member_days_day_idx on public.member_days (day);

alter table public.member_days enable row level security;
revoke all on public.member_days from anon, authenticated;
grant select, insert, update, delete on public.member_days to service_role;

comment on column public.member_days.entry is 'PRIVATE journal text. Never display in admin tools.';

alter table public.user_profiles add column if not exists snapshot      jsonb;
alter table public.user_profiles add column if not exists report        jsonb;
alter table public.user_profiles add column if not exists journals      jsonb;
alter table public.user_profiles add column if not exists daily_scrolls jsonb;
alter table public.user_profiles add column if not exists routines      jsonb;

commit;
