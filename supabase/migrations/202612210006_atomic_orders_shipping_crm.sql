-- Migration 0006: Atomic Basket Reservation, Expiry, Shipping/VAT Config, Refund Ledger & CRM (PROMPT 005)
-- Depends on: 202612210001, 202612210003, 202612210004, 202612210005
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Single-Transaction Atomic Basket Reservation & Expiry
-- ============================================================================

alter table public.orders
  add column if not exists reconciliation_status text not null default 'none'
    check (reconciliation_status in ('none', 'delayed_payment_after_expiry_needs_review', 'reconciled')),
  add column if not exists cancellation_reason text;

-- 1. Single-transaction atomic basket reservation RPC
-- Locks all requested (variant_id, location_id) rows in deterministic order.
-- Either reserves the complete basket or aborts with zero partial changes.
create or replace function public.reserve_order_stock(
  p_order_id uuid,
  p_lines jsonb,
  p_actor_id uuid default null,
  p_actor_type text default 'customer'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_line record;
  v_row public.inventory_levels;
  v_available int;
  v_key text;
begin
  if p_lines is null or jsonb_array_length(p_lines) = 0 then
    raise exception 'Order must contain at least one line item';
  end if;

  for v_line in
    select
      (elem->>'variant_id')::uuid as variant_id,
      (elem->>'location_id')::uuid as location_id,
      (elem->>'qty')::int as qty
    from jsonb_array_elements(p_lines) as elem
    order by (elem->>'variant_id')::uuid, (elem->>'location_id')::uuid
  loop
    if v_line.qty is null or v_line.qty <= 0 then
      raise exception 'Line quantity must be positive';
    end if;

    v_key := 'reserve:' || p_order_id::text || ':' || v_line.variant_id::text;

    select * into v_row
    from public.inventory_levels
    where variant_id = v_line.variant_id and location_id = v_line.location_id
    for update;

    if not found then
      raise exception 'No inventory record for variant % at location %', v_line.variant_id, v_line.location_id;
    end if;

    if exists (select 1 from public.inventory_movements where idempotency_key = v_key) then
      continue;
    end if;

    v_available := greatest(0, v_row.on_hand - v_row.reserved - v_row.damaged - v_row.quarantined);
    if v_available < v_line.qty then
      raise exception 'Insufficient available stock for variant %: requested %, available %',
        v_line.variant_id, v_line.qty, v_available;
    end if;

    update public.inventory_levels
    set reserved = reserved + v_line.qty, updated_at = now()
    where id = v_row.id
    returning * into v_row;

    insert into public.inventory_movements (
      variant_id, location_id, movement_type, bucket,
      qty_before, qty_change, qty_after, reason, reference_type, reference_id,
      actor_id, actor_type, idempotency_key
    ) values (
      v_line.variant_id, v_line.location_id, 'order_allocation', 'reserved',
      v_row.reserved - v_line.qty, v_line.qty, v_row.reserved,
      'Atomic basket reservation', 'order', p_order_id::text,
      p_actor_id, p_actor_type, v_key
    );
  end loop;
end;
$$;

-- 2. Idempotent Reservation Expiry Processor (independent of customer returning)
create or replace function public.release_expired_order_reservations(p_limit int default 100)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_item record;
  v_released_count int := 0;
begin
  for v_order in
    select id
    from public.orders
    where status = 'pending_payment'
      and payment_status in ('unpaid', 'failed')
      and reservation_expires_at is not null
      and reservation_expires_at < now()
    order by reservation_expires_at asc
    limit p_limit
    for update skip locked
  loop
    for v_item in
      select variant_id, location_id, qty_ordered
      from public.order_items
      where order_id = v_order.id
        and variant_id is not null
        and location_id is not null
      order by variant_id, location_id
    loop
      perform public.release_variant_stock(
        v_item.variant_id,
        v_item.location_id,
        v_item.qty_ordered,
        v_order.id::text,
        null,
        'system',
        'expire:' || v_order.id::text || ':' || v_item.variant_id::text
      );
    end loop;

    update public.orders
    set
      status = 'cancelled',
      cancellation_reason = 'reservation_expired',
      cancelled_at = now(),
      updated_at = now()
    where id = v_order.id;

    v_released_count := v_released_count + 1;
  end loop;

  return v_released_count;
end;
$$;

revoke all on function public.reserve_order_stock(uuid, jsonb, uuid, text) from public, anon, authenticated;
grant execute on function public.reserve_order_stock(uuid, jsonb, uuid, text) to service_role;

revoke all on function public.release_expired_order_reservations(int) from public, anon, authenticated;
grant execute on function public.release_expired_order_reservations(int) to service_role;

-- ============================================================================
-- PART B: Configurable Shipping Zones/Methods, Tax Classes & Refund Ledger
-- ============================================================================

create table if not exists public.tax_classes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  rate numeric(5, 4) not null check (rate >= 0 and rate <= 1),
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.tax_classes (code, name, rate, is_default) values
  ('standard_vat_20', 'UK Standard VAT (20%)', 0.2000, true),
  ('zero_rated_0', 'UK Zero-Rated (0% — Helmets/Kids)', 0.0000, false),
  ('exempt', 'VAT Exempt', 0.0000, false)
on conflict (code) do nothing;

create table if not exists public.shipping_zones (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  countries text[] not null default '{GB}',
  is_active boolean not null default true
);

insert into public.shipping_zones (code, name, countries) values
  ('uk-mainland', 'UK Mainland', '{GB}')
on conflict (code) do nothing;

create table if not exists public.shipping_methods (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.shipping_zones(id) on delete cascade,
  code text unique not null,
  name text not null,
  base_rate_gbp numeric(10, 2) not null check (base_rate_gbp >= 0),
  free_threshold_gbp numeric(10, 2) check (free_threshold_gbp >= 0),
  excluded_shipping_classes text[] not null default '{}',
  estimated_days text,
  is_default boolean not null default false,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.shipping_methods (zone_id, code, name, base_rate_gbp, free_threshold_gbp, estimated_days, is_default)
select id, 'uk-standard', 'UK Standard Tracked Delivery', 4.99, 50.00, '1-2 working days', true
from public.shipping_zones where code = 'uk-mainland'
on conflict (code) do nothing;

-- Persistent, Auditable Refund Transaction Records
create table if not exists public.order_refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  return_id uuid references public.order_returns(id) on delete set null,
  payment_id uuid references public.order_payments(id) on delete set null,
  provider text not null default 'stripe',
  provider_refund_id text unique,
  amount_gbp numeric(10, 2) not null check (amount_gbp > 0),
  reason text not null,
  status text not null default 'pending_provider' check (status in ('pending_provider', 'succeeded', 'failed')),
  initiated_by uuid references public.admin_users(id) on delete set null,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_refunds_order on public.order_refunds (order_id);

-- ============================================================================
-- PART C: Customers, CRM, Leads, Enquiries, Quotes, Support & Reviews (PROMPT 005)
-- ============================================================================

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  first_name text,
  last_name text,
  phone text,
  marketing_opt_in boolean not null default false,
  consent_recorded_at timestamptz,
  consent_source text,
  tags text[] not null default '{}',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customers_email on public.customers (email);

alter table public.orders
  add column if not exists customer_id uuid references public.customers(id) on delete set null;

alter table public.inquiries
  add column if not exists customer_id uuid references public.customers(id) on delete set null,
  add column if not exists status text not null default 'new'
    check (status in ('new', 'contacted', 'qualified', 'quoted', 'converted', 'resolved', 'archived')),
  add column if not exists assigned_to uuid references public.admin_users(id) on delete set null,
  add column if not exists source text not null default 'contact_form',
  add column if not exists estimated_value_gbp numeric(10, 2),
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.customer_quotes (
  id uuid primary key default gen_random_uuid(),
  quote_number text unique not null,
  customer_id uuid not null references public.customers(id) on delete cascade,
  inquiry_id uuid references public.inquiries(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'expired', 'declined')),
  items jsonb not null default '[]'::jsonb,
  total_gbp numeric(10, 2) not null check (total_gbp >= 0),
  valid_until date,
  notes text,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text unique not null,
  customer_id uuid not null references public.customers(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  subject text not null,
  status text not null default 'open' check (status in ('open', 'pending_customer', 'resolved', 'closed')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  assigned_to uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  author_name text not null,
  rating int not null check (rating >= 1 and rating <= 5),
  title text,
  body text not null,
  is_verified_purchase boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  moderated_by uuid references public.admin_users(id) on delete set null,
  moderated_at timestamptz,
  created_at timestamptz not null default now()
);

-- RLS
alter table public.tax_classes enable row level security;
alter table public.shipping_zones enable row level security;
alter table public.shipping_methods enable row level security;
alter table public.order_refunds enable row level security;
alter table public.customers enable row level security;
alter table public.customer_quotes enable row level security;
alter table public.support_tickets enable row level security;
alter table public.product_reviews enable row level security;

create policy "Public read active tax_classes" on public.tax_classes for select using (is_active = true);
create policy "Public read active shipping_zones" on public.shipping_zones for select using (is_active = true);
create policy "Public read active shipping_methods" on public.shipping_methods for select using (is_active = true);
create policy "Public read approved reviews" on public.product_reviews
  for select using (status = 'approved' or public.admin_has_permission('reviews:moderate'));

create policy "Admin read order_refunds" on public.order_refunds for select using (public.admin_has_permission('orders:read'));
create policy "Admin read customers" on public.customers for select using (public.admin_has_permission('customers:read'));
create policy "Admin read inquiries" on public.inquiries for select using (public.admin_has_permission('leads:read'));
create policy "Admin read customer_quotes" on public.customer_quotes for select using (public.admin_has_permission('leads:read'));
create policy "Admin read support_tickets" on public.support_tickets for select using (public.admin_has_permission('leads:read'));
