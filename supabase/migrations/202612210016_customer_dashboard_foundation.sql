-- Migration 0016: Customer Dashboard Foundation (Auth Linking, Addresses, Tracking & Customer RLS)
-- Depends on: 202612210001 through 202612210015
-- Do NOT apply directly to production without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Customer Identity Linking
-- ============================================================================

alter table public.customers
  add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null,
  add column if not exists email_verified_at timestamptz,
  add column if not exists preferred_units text not null default 'metric'
    check (preferred_units in ('metric', 'imperial'));

create index if not exists idx_customers_auth_user_id
  on public.customers (auth_user_id)
  where auth_user_id is not null;

-- ============================================================================
-- PART B: Customer Address Book
-- ============================================================================

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  label text,
  recipient_name text not null,
  phone text,
  line1 text not null,
  line2 text,
  city text not null,
  county text,
  postcode text not null,
  country text not null default 'GB',
  is_default_shipping boolean not null default false,
  is_default_billing boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_addresses_customer
  on public.customer_addresses (customer_id);

create unique index if not exists idx_customer_addresses_default_shipping
  on public.customer_addresses (customer_id)
  where is_default_shipping = true;

create unique index if not exists idx_customer_addresses_default_billing
  on public.customer_addresses (customer_id)
  where is_default_billing = true;

-- ============================================================================
-- PART C: Order Fulfilment Tracking Extensions
-- ============================================================================

alter table public.order_fulfilments
  add column if not exists tracking_url text,
  add column if not exists estimated_delivery_at timestamptz;

-- ============================================================================
-- PART D: Hardened Customer Identity Helper
-- ============================================================================

create or replace function public.current_customer_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.customers where auth_user_id = auth.uid() limit 1;
$$;

revoke all on function public.current_customer_id() from public, anon;
grant execute on function public.current_customer_id() to authenticated, service_role;

-- Public RLS policies on products, product_variants, collections, cms_pages,
-- url_redirects, and product_reviews reference admin_has_permission(), so anon
-- must have EXECUTE privilege (the function safely returns false for anon).
grant execute on function public.admin_requires_mfa(uuid) to anon, authenticated, service_role;
grant execute on function public.is_verified_admin() to anon, authenticated, service_role;
grant execute on function public.admin_has_permission(text) to anon, authenticated, service_role;

-- ============================================================================
-- PART E: Customer Row Level Security (Preserves Existing Admin Policies)
-- ============================================================================

-- 1. customers: customer can read & update safe profile columns only
revoke update on public.customers from anon, authenticated;
grant update (first_name, last_name, phone, preferred_units, updated_at)
  on public.customers to authenticated;

drop policy if exists "Customer read own profile" on public.customers;
create policy "Customer read own profile" on public.customers
  for select using (auth_user_id = auth.uid());

drop policy if exists "Customer update own profile" on public.customers;
create policy "Customer update own profile" on public.customers
  for update
  using (auth_user_id = auth.uid())
  with check (auth_user_id = auth.uid());

-- 2. customer_addresses: isolated by current_customer_id()
alter table public.customer_addresses enable row level security;

drop policy if exists "Admin read customer_addresses" on public.customer_addresses;
create policy "Admin read customer_addresses" on public.customer_addresses
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer manage own addresses" on public.customer_addresses;
create policy "Customer manage own addresses" on public.customer_addresses
  for all
  using (customer_id = public.current_customer_id())
  with check (customer_id = public.current_customer_id());

-- 3. orders & order_items (unit_cost_gbp remains revoked via Migration 0015)
drop policy if exists "Customer read own orders" on public.orders;
create policy "Customer read own orders" on public.orders
  for select using (customer_id = public.current_customer_id());

drop policy if exists "Customer read own order_items" on public.order_items;
create policy "Customer read own order_items" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = public.current_customer_id()
    )
  );

-- 4. order_fulfilments & order_fulfilment_items
drop policy if exists "Customer read own order_fulfilments" on public.order_fulfilments;
create policy "Customer read own order_fulfilments" on public.order_fulfilments
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = public.current_customer_id()
    )
  );

drop policy if exists "Customer read own order_fulfilment_items" on public.order_fulfilment_items;
create policy "Customer read own order_fulfilment_items" on public.order_fulfilment_items
  for select using (
    exists (
      select 1
      from public.order_fulfilments f
      join public.orders o on o.id = f.order_id
      where f.id = fulfilment_id and o.customer_id = public.current_customer_id()
    )
  );

-- 5. order_documents (metadata + storage object read)
drop policy if exists "Customer read own order_documents" on public.order_documents;
create policy "Customer read own order_documents" on public.order_documents
  for select using (
    customer_id = public.current_customer_id()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = public.current_customer_id()
    )
  );

-- 6. customer_consents & customer_privacy_requests
drop policy if exists "Customer read own consents" on public.customer_consents;
create policy "Customer read own consents" on public.customer_consents
  for select using (customer_id = public.current_customer_id());

drop policy if exists "Customer insert own consents" on public.customer_consents;
create policy "Customer insert own consents" on public.customer_consents
  for insert with check (customer_id = public.current_customer_id());

drop policy if exists "Customer read own privacy requests" on public.customer_privacy_requests;
create policy "Customer read own privacy requests" on public.customer_privacy_requests
  for select using (customer_id = public.current_customer_id());

drop policy if exists "Customer insert own privacy requests" on public.customer_privacy_requests;
create policy "Customer insert own privacy requests" on public.customer_privacy_requests
  for insert with check (customer_id = public.current_customer_id());

-- ============================================================================
-- ROLLBACK GUIDANCE (Manual if reverting 0016 on staging)
-- ============================================================================
-- drop policy if exists "Customer insert own privacy requests" on public.customer_privacy_requests;
-- drop policy if exists "Customer read own privacy requests" on public.customer_privacy_requests;
-- drop policy if exists "Customer insert own consents" on public.customer_consents;
-- drop policy if exists "Customer read own consents" on public.customer_consents;
-- drop policy if exists "Customer read own order_documents" on public.order_documents;
-- drop policy if exists "Customer read own order_fulfilment_items" on public.order_fulfilment_items;
-- drop policy if exists "Customer read own order_fulfilments" on public.order_fulfilments;
-- drop policy if exists "Customer read own order_items" on public.order_items;
-- drop policy if exists "Customer read own orders" on public.orders;
-- drop table if exists public.customer_addresses;
-- drop policy if exists "Customer update own profile" on public.customers;
-- drop policy if exists "Customer read own profile" on public.customers;
-- drop function if exists public.current_customer_id();
-- alter table public.order_fulfilments drop column if exists estimated_delivery_at, drop column if exists tracking_url;
-- alter table public.customers drop column if exists preferred_units, drop column if exists email_verified_at, drop column if exists auth_user_id;
