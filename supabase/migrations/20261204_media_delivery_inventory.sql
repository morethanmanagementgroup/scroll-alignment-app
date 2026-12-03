-- ============================================================
-- Dec 4 2026 — media library, digital delivery, inventory,
-- content thumbnails/links, launch email log.
-- ADDITIVE ONLY: new columns are nullable, new tables and buckets
-- are created only if missing. Safe to run more than once.
-- Run after 20261203_commerce_waitlist_content.sql.
-- ============================================================

begin;

-- ── Content: thumbnail + linked landing page ────────────────
alter table public.content_items add column if not exists thumbnail_url text;
alter table public.content_items add column if not exists link_url      text;

-- ── Products: inventory (null = not tracked) ─────────────────
alter table public.products add column if not exists inventory integer
  check (inventory is null or inventory >= 0);

-- Atomic stock decrement used by the Stripe webhook. Never goes below 0.
create or replace function public.decrement_inventory(p_sku text, p_qty integer)
returns void language sql security definer set search_path = public as $$
  update public.products
     set inventory = greatest(inventory - p_qty, 0), updated_at = now()
   where sku = p_sku and inventory is not null;
$$;
revoke all on function public.decrement_inventory(text, integer) from public, anon, authenticated;

-- ── Media library (uploaded by admins) ──────────────────────
create table if not exists public.media_assets (
  id           uuid primary key default gen_random_uuid(),
  path         text not null unique,       -- object path in the "media" bucket
  url          text not null,              -- public URL
  brand        text check (brand in ('scroll','brainz','collab')),
  kind         text check (kind in ('image','video','pdf','other')),
  alt_text     text,
  approved     boolean not null default false,
  uploaded_by  text,
  created_at   timestamptz not null default now()
);
alter table public.media_assets enable row level security;

-- ── Site image slots (override lib/media/assets.ts without code) ──
create table if not exists public.media_slots (
  slot          text primary key,          -- e.g. 'brainz.hero'
  src           text,
  mobile_src    text,
  video_src     text,
  poster        text,
  alt           text,
  focal         text,                      -- CSS object-position, e.g. '50% 30%'
  mobile_focal  text,
  approved      boolean not null default false,
  updated_by    text,
  updated_at    timestamptz not null default now()
);
alter table public.media_slots enable row level security;

-- ── Launch / announcement emails (log of every send) ────────
create table if not exists public.email_broadcasts (
  id           uuid primary key default gen_random_uuid(),
  list         text not null,
  subject      text not null,
  body_html    text not null,
  test_sent_at timestamptz,
  test_sent_to text,
  sent_at      timestamptz,
  sent_count   integer not null default 0,
  created_by   text,
  created_at   timestamptz not null default now()
);
alter table public.email_broadcasts enable row level security;

-- ── Storage buckets ─────────────────────────────────────────
-- "media": public read (site images and video), admin uploads through signed URLs.
-- "products": PRIVATE. Digital journal PDFs; served only through short-lived
-- signed links to customers who hold the entitlement.
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('products', 'products', false)
on conflict (id) do nothing;

commit;
