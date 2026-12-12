-- ============================================================
-- SCROLL ALIGNMENT — Baseline schema for a FRESH test project
--
-- Production's original tables were created by hand in May 2026 and
-- are not in the migrations folder. Run this file ONCE in a brand-new,
-- empty Supabase project (e.g. a Preview/test project), then run
-- referrals-table.sql and the files in migrations/ in date order.
--
-- NEVER run this against production: production already has these
-- tables. It only creates what's missing, but it is not needed there.
-- ============================================================

begin;

-- Member profiles: one row per auth user, app data in profile jsonb.
create table if not exists public.user_profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  profile     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists user_profiles_email_idx on public.user_profiles (lower(email));
alter table public.user_profiles enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_profiles' and policyname='Owner can read') then
    create policy "Owner can read" on public.user_profiles for select to authenticated using (auth.uid() = id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_profiles' and policyname='Owner can insert') then
    create policy "Owner can insert" on public.user_profiles for insert to authenticated with check (auth.uid() = id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_profiles' and policyname='Owner can update') then
    create policy "Owner can update" on public.user_profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
  end if;
end $$;

-- Admin-curated daily themes (server routes only, service role).
create table if not exists public.admin_themes (
  date        text primary key,
  data        jsonb not null,
  updated_at  timestamptz not null default now()
);
alter table public.admin_themes enable row level security;

-- Legacy /unlock flow: payments seen before the profile exists.
create table if not exists public.pending_payments (
  email       text primary key,
  session_id  text,
  plan        text,
  created_at  timestamptz not null default now()
);
alter table public.pending_payments enable row level security;

commit;
