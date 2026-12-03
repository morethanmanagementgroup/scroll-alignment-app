-- ============================================================
-- SCROLL ALIGNMENT × BEYOND THE BRAINZ — Dec 2026 foundation
--
-- ADDITIVE ONLY. Creates new tables; changes no existing table or row.
-- Safe to run more than once. Run after the Phase 0 / Phase 1 files.
--
-- Creates:
--   waitlist_signups   prelaunch lists, consent and campaign attribution
--   products           admin overrides for price / status / approval
--   orders, order_items  unified store orders (both brands), by revenue category
--   entitlements       what each customer can access, and why
--   billing_customers  Supabase user ↔ Stripe customer
--   stripe_events      webhook idempotency log
--   content_items      editorial workflow (draft → published)
--   qr_links           printed-journal QR codes → online media
--   admin_users        role-based admin access
--
-- Row-level security is ON for every table. Only server routes
-- (service role) write. Signed-in customers may read their own
-- orders and entitlements.
-- ============================================================

begin;

create extension if not exists pgcrypto;

-- ── Waitlist ─────────────────────────────────────────────────
create table if not exists public.waitlist_signups (
  id                uuid primary key default gen_random_uuid(),
  email             text not null,
  list              text not null check (list in ('scroll','brainz','brainz365','brainz-merch')),
  first_name        text,
  marketing_consent boolean not null default false,
  consent_text      text,
  consent_at        timestamptz,
  source_path       text,
  utm_source        text,
  utm_medium        text,
  utm_campaign      text,
  utm_content       text,
  referrer_code     text,
  user_agent        text,
  unsubscribed_at   timestamptz,
  created_at        timestamptz not null default now(),
  unique (email, list)
);
create index if not exists waitlist_signups_created_idx on public.waitlist_signups (created_at desc);

-- ── Product overrides ────────────────────────────────────────
create table if not exists public.products (
  sku          text primary key,
  price_cents  integer check (price_cents is null or price_cents > 0),
  status       text check (status in ('hidden','coming_soon','waitlist','preorder','live')),
  approval     text check (approval in ('approved','proposed')),
  name         text,
  summary      text,
  updated_at   timestamptz not null default now(),
  updated_by   text
);

-- ── Customers ────────────────────────────────────────────────
create table if not exists public.billing_customers (
  user_id             uuid primary key,
  email               text,
  stripe_customer_id  text unique not null,
  created_at          timestamptz not null default now()
);

-- ── Orders ───────────────────────────────────────────────────
create table if not exists public.orders (
  id                      uuid primary key default gen_random_uuid(),
  stripe_session_id       text unique not null,
  stripe_payment_intent   text,
  stripe_subscription_id  text,
  stripe_customer_id      text,
  user_id                 uuid,
  email                   text,
  status                  text not null default 'paid'
                          check (status in ('paid','partially_refunded','refunded','canceled')),
  currency                text not null default 'usd',
  amount_subtotal         integer not null default 0,
  amount_discount         integer not null default 0,
  amount_tax              integer not null default 0,
  amount_shipping         integer not null default 0,
  amount_total            integer not null default 0,
  amount_refunded         integer not null default 0,
  shipping                jsonb,
  fulfillment_status      text not null default 'not_required'
                          check (fulfillment_status in ('not_required','unfulfilled','preorder','fulfilled','shipped','delivered','returned')),
  tracking_number         text,
  tracking_url            text,
  is_test                 boolean not null default false,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders (user_id);
create index if not exists orders_email_idx on public.orders (lower(email));
create index if not exists orders_pi_idx on public.orders (stripe_payment_intent);

create table if not exists public.order_items (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references public.orders(id) on delete cascade,
  sku               text not null,
  name              text not null,
  brand             text not null check (brand in ('scroll','brainz','collab')),
  kind              text not null,
  revenue_category  text not null,
  quantity          integer not null check (quantity > 0),
  unit_amount       integer not null,
  amount_total      integer not null
);
create index if not exists order_items_order_idx on public.order_items (order_id);

-- ── Entitlements ─────────────────────────────────────────────
create table if not exists public.entitlements (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid,
  email                   text,
  entitlement             text not null,
  source_order_id         uuid references public.orders(id) on delete set null,
  stripe_subscription_id  text,
  status                  text not null default 'active' check (status in ('active','past_due','revoked','expired')),
  starts_at               timestamptz not null default now(),
  expires_at              timestamptz,
  revoked_reason          text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  unique (source_order_id, entitlement)
);
create index if not exists entitlements_user_idx on public.entitlements (user_id);
create index if not exists entitlements_sub_idx on public.entitlements (stripe_subscription_id);

-- ── Webhook idempotency ──────────────────────────────────────
create table if not exists public.stripe_events (
  id            text primary key,
  type          text not null,
  received_at   timestamptz not null default now(),
  processed_at  timestamptz
);

-- ── Content ──────────────────────────────────────────────────
create table if not exists public.content_items (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  brand            text not null default 'brainz' check (brand in ('scroll','brainz','collab')),
  category         text not null,
  status           text not null default 'draft'
                   check (status in ('draft','generated','pending_review','approved','scheduled','published','archived')),
  publish_at       timestamptz,
  campaign         text,
  media_url        text,
  media_type       text check (media_type in ('image','video')),
  caption          text,
  body             text,
  alt_text         text,
  product_sku      text,
  seo_title        text,
  seo_description  text,
  approved_by      text,
  approved_at      timestamptz,
  created_by       text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists content_items_public_idx on public.content_items (brand, status, publish_at desc);

-- ── QR codes for printed pages ───────────────────────────────
create table if not exists public.qr_links (
  code         text primary key,
  target_path  text not null check (target_path like '/%'),
  label        text,
  product_sku  text,
  active       boolean not null default true,
  scans        integer not null default 0,
  created_at   timestamptz not null default now()
);

-- ── Admin roles ──────────────────────────────────────────────
-- The ADMIN_EMAIL account is always owner. Add others here, e.g.
--   insert into public.admin_users (email, role) values ('editor@example.com', 'editor');
create table if not exists public.admin_users (
  email       text primary key,
  role        text not null check (role in ('owner','admin','editor','support')),
  created_at  timestamptz not null default now()
);

-- ── Row-level security ──────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['waitlist_signups','products','billing_customers','orders','order_items',
                           'entitlements','stripe_events','content_items','qr_links','admin_users'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke truncate on public.%I from anon, authenticated', t);
  end loop;
end $$;

drop policy if exists orders_select_own on public.orders;
create policy orders_select_own on public.orders
  for select to authenticated using (user_id = auth.uid());

drop policy if exists order_items_select_own on public.order_items;
create policy order_items_select_own on public.order_items
  for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

drop policy if exists entitlements_select_own on public.entitlements;
create policy entitlements_select_own on public.entitlements
  for select to authenticated using (user_id = auth.uid());

-- Atomic QR scan counter (called by the server).
create or replace function public.qr_hit(p_code text)
returns text language sql security definer set search_path = public as $$
  update public.qr_links set scans = scans + 1 where code = p_code and active returning target_path;
$$;
revoke all on function public.qr_hit(text) from public, anon, authenticated;

commit;
