-- Migration 0020: Stripe Embedded Checkout & Terminal S710 POS Support
-- Depends on: 202612210001 through 202612210019
-- Do NOT apply directly to production without reviewing supabase/migrations/README.md.

alter table public.orders
  add column if not exists stripe_checkout_session_id text unique,
  add column if not exists channel text not null default 'online'
    check (channel in ('online', 'pos')),
  add column if not exists terminal_reader_id text,
  add column if not exists terminal_location_id text;

create index if not exists idx_orders_channel_created
  on public.orders (channel, created_at desc);

create unique index if not exists idx_order_refunds_provider_refund_id
  on public.order_refunds (provider_refund_id)
  where provider_refund_id is not null;

create table if not exists public.stripe_terminal_locations (
  id uuid primary key default gen_random_uuid(),
  stripe_location_id text unique,
  display_name text not null,
  address_line1 text not null,
  city text not null,
  postal_code text not null,
  country text not null default 'GB',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.stripe_terminal_locations (
  display_name, address_line1, city, postal_code, country, is_default
)
select
  'Peak Bikes Chesterfield',
  'Unit 2 Old Brick Works Lane',
  'Chesterfield',
  'S41 7JD',
  'GB',
  true
where not exists (select 1 from public.stripe_terminal_locations);

create table if not exists public.stripe_terminal_readers (
  id uuid primary key default gen_random_uuid(),
  stripe_reader_id text not null unique,
  location_id uuid references public.stripe_terminal_locations(id) on delete set null,
  stripe_location_id text,
  label text not null,
  device_type text not null default 'stripe_s710',
  status text not null default 'offline'
    check (status in ('online', 'offline', 'unknown')),
  ip_address text,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.stripe_terminal_locations enable row level security;
alter table public.stripe_terminal_readers enable row level security;

drop policy if exists "Admin read stripe_terminal_locations" on public.stripe_terminal_locations;
create policy "Admin read stripe_terminal_locations" on public.stripe_terminal_locations
  for select using (public.admin_has_permission('orders:read'));

drop policy if exists "Admin read stripe_terminal_readers" on public.stripe_terminal_readers;
create policy "Admin read stripe_terminal_readers" on public.stripe_terminal_readers
  for select using (public.admin_has_permission('orders:read'));
