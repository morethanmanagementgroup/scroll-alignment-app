-- ============================================================
-- SCROLL ALIGNMENT — Dec 26: owner command center
-- Additive only, safe to run more than once. Run after the Dec 14
-- migration. Rollback: see the bottom of this file.
--
-- Every new table is server-only: row-level security is on, there
-- are no policies, and the browser roles have no grants.
-- ============================================================
begin;

-- How each order was paid, and with which code (written by the Stripe webhook).
alter table public.orders add column if not exists payment_method text;
alter table public.orders add column if not exists payment_wallet text;
alter table public.orders add column if not exists card_brand     text;
alter table public.orders add column if not exists card_last4     text;
alter table public.orders add column if not exists promo_code     text;

-- 'comp'   = given free by the owner
-- 'legacy' = paid before orders were recorded, written down when access changed
alter table public.entitlements add column if not exists source text;

-- Codes made in the command center. Stripe enforces the discount and the limits.
create table if not exists public.cc_codes (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique,
  stripe_promo_id  text not null unique,
  kind             text not null check (kind in ('free','percent','amount')),
  amount           integer,
  scope            text not null check (scope in ('reading','membership','digital','everything')),
  max_uses         integer not null check (max_uses > 0),
  made_for         text,
  expires_at       timestamptz,
  active           boolean not null default true,
  is_test          boolean not null default false,
  created_at       timestamptz not null default now()
);

-- Contact form messages and the replies sent to them.
create table if not exists public.cc_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text,
  email       text not null,
  topic       text not null default 'other' check (topic in ('support','billing','partnership','other')),
  body        text not null,
  status      text not null default 'waiting' check (status in ('waiting','replied','closed')),
  created_at  timestamptz not null default now()
);
create index if not exists cc_messages_status_idx on public.cc_messages (status, created_at desc);
create index if not exists cc_messages_email_idx on public.cc_messages (lower(email));

create table if not exists public.cc_replies (
  id          uuid primary key default gen_random_uuid(),
  message_id  uuid not null references public.cc_messages(id) on delete cascade,
  body        text not null,
  created_at  timestamptz not null default now()
);
create index if not exists cc_replies_message_idx on public.cc_replies (message_id);

create table if not exists public.cc_leads (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  email        text,
  about        text,
  source       text,
  stage        text not null default 'new' check (stage in ('new','talking','offer','won','lost')),
  value_cents  integer not null default 0 check (value_cents >= 0),
  next_step    text,
  next_on      date,
  message_id   uuid references public.cc_messages(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.cc_campaigns (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  tag           text not null unique check (tag ~ '^[a-z0-9-]{2,60}$'),
  channels      text,
  starts_on     date,
  ends_on       date,
  goal_signups  integer check (goal_signups >= 0),
  goal_paid     integer check (goal_paid >= 0),
  status        text not null default 'planned' check (status in ('idea','planned','running','done')),
  created_at    timestamptz not null default now()
);

create table if not exists public.cc_posts (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  caption      text,
  channel      text not null check (channel in ('instagram','tiktok','threads','youtube','email','other')),
  post_at      timestamptz,
  tag          text not null unique check (tag ~ '^[a-z0-9-]{2,60}$'),
  campaign_id  uuid references public.cc_campaigns(id) on delete set null,
  status       text not null default 'draft' check (status in ('draft','approved','posted')),
  created_at   timestamptz not null default now()
);

create table if not exists public.cc_moves (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  why         text,
  area        text not null default 'Launch' check (area in ('Launch','Marketing','Leads','Members','Money')),
  due_on      date not null,
  done_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists cc_moves_open_idx on public.cc_moves (due_on) where done_at is null;

-- What the owner changed: access given or removed, codes made or stopped.
create table if not exists public.cc_audit (
  id          bigint generated always as identity primary key,
  actor       text not null,
  action      text not null,
  detail      jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['cc_codes','cc_messages','cc_replies','cc_leads','cc_campaigns','cc_posts','cc_moves','cc_audit'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

commit;

-- Rollback (only if needed; deletes everything saved in the command center):
-- drop table if exists public.cc_replies, public.cc_leads, public.cc_messages, public.cc_posts,
--   public.cc_campaigns, public.cc_codes, public.cc_moves, public.cc_audit;
-- alter table public.orders drop column if exists payment_method, drop column if exists payment_wallet,
--   drop column if exists card_brand, drop column if exists card_last4, drop column if exists promo_code;
-- alter table public.entitlements drop column if exists source;
