-- Migration 0005: Inventory/PO Integrity Hardening + Orders, Payments, Fulfilment & Returns (PROMPT 004)
-- Depends on: 202612210001, 202612210003, 202612210004
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Inventory, Reservation, PO Reconciliation & Security Hardening
-- ============================================================================

-- 1. Stock integrity constraint: reserved + damaged + quarantined <= on_hand
alter table public.inventory_levels
  drop constraint if exists chk_inventory_buckets_within_on_hand;

alter table public.inventory_levels
  add constraint chk_inventory_buckets_within_on_hand
  check (reserved + damaged + quarantined <= on_hand);

-- 2. Movement ledger actor classification & idempotency key
alter table public.inventory_movements
  add column if not exists actor_type text not null default 'admin'
    check (actor_type in ('admin', 'customer', 'webhook', 'system', 'integration')),
  add column if not exists idempotency_key text;

create unique index if not exists idx_inventory_movements_idempotency
  on public.inventory_movements (idempotency_key)
  where idempotency_key is not null;

-- 3. Idempotent, concurrency-safe reservation RPC
create or replace function public.reserve_variant_stock(
  p_variant_id uuid,
  p_location_id uuid,
  p_qty int,
  p_order_id text,
  p_actor_id uuid default null,
  p_actor_type text default 'customer',
  p_idempotency_key text default null
)
returns public.inventory_levels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.inventory_levels;
  v_available int;
  v_key text;
begin
  if p_qty <= 0 then raise exception 'Reservation quantity must be positive'; end if;

  v_key := coalesce(p_idempotency_key, 'reserve:' || p_order_id || ':' || p_variant_id::text);

  select * into v_row
  from public.inventory_levels
  where variant_id = p_variant_id and location_id = p_location_id
  for update;

  if not found then
    raise exception 'No inventory record for variant % at location %', p_variant_id, p_location_id;
  end if;

  -- Idempotency check inside row lock
  if exists (select 1 from public.inventory_movements where idempotency_key = v_key) then
    return v_row;
  end if;

  v_available := greatest(0, v_row.on_hand - v_row.reserved - v_row.damaged - v_row.quarantined);
  if v_available < p_qty then
    raise exception 'Insufficient available stock: requested %, available %', p_qty, v_available;
  end if;

  update public.inventory_levels
  set reserved = reserved + p_qty, updated_at = now()
  where id = v_row.id
  returning * into v_row;

  insert into public.inventory_movements (
    variant_id, location_id, movement_type, bucket,
    qty_before, qty_change, qty_after, reason, reference_type, reference_id,
    actor_id, actor_type, idempotency_key
  ) values (
    p_variant_id, p_location_id, 'order_allocation', 'reserved',
    v_row.reserved - p_qty, p_qty, v_row.reserved,
    'Order stock reservation', 'order', p_order_id,
    p_actor_id, p_actor_type, v_key
  );

  return v_row;
end;
$$;

-- 4. Idempotent release RPC
create or replace function public.release_variant_stock(
  p_variant_id uuid,
  p_location_id uuid,
  p_qty int,
  p_order_id text,
  p_actor_id uuid default null,
  p_actor_type text default 'system',
  p_idempotency_key text default null
)
returns public.inventory_levels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.inventory_levels;
  v_release int;
  v_key text;
begin
  if p_qty <= 0 then raise exception 'Release quantity must be positive'; end if;

  v_key := coalesce(p_idempotency_key, 'release:' || p_order_id || ':' || p_variant_id::text);

  select * into v_row
  from public.inventory_levels
  where variant_id = p_variant_id and location_id = p_location_id
  for update;

  if not found then raise exception 'Inventory record not found'; end if;

  if exists (select 1 from public.inventory_movements where idempotency_key = v_key) then
    return v_row;
  end if;

  v_release := least(p_qty, v_row.reserved);
  update public.inventory_levels
  set reserved = reserved - v_release, updated_at = now()
  where id = v_row.id
  returning * into v_row;

  insert into public.inventory_movements (
    variant_id, location_id, movement_type, bucket,
    qty_before, qty_change, qty_after, reason, reference_type, reference_id,
    actor_id, actor_type, idempotency_key
  ) values (
    p_variant_id, p_location_id, 'order_cancellation', 'reserved',
    v_row.reserved + v_release, -v_release, v_row.reserved,
    'Order cancelled / reservation expired', 'order', p_order_id,
    p_actor_id, p_actor_type, v_key
  );

  return v_row;
end;
$$;

-- 5. Transactional PO cancel (clears outstanding incoming quantities)
create or replace function public.cancel_purchase_order(
  p_po_id uuid,
  p_actor_id uuid
)
returns public.purchase_orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_po public.purchase_orders;
  v_item record;
  v_outstanding int;
begin
  select * into v_po from public.purchase_orders where id = p_po_id for update;
  if not found then raise exception 'Purchase order not found'; end if;
  if v_po.status in ('received', 'cancelled') then
    return v_po;
  end if;

  if v_po.status in ('submitted', 'partially_received') then
    for v_item in
      select id, variant_id, qty_ordered, qty_received
      from public.purchase_order_items
      where purchase_order_id = p_po_id
    loop
      v_outstanding := greatest(0, v_item.qty_ordered - v_item.qty_received);
      if v_outstanding > 0 then
        update public.inventory_levels
        set incoming = greatest(0, incoming - v_outstanding), updated_at = now()
        where variant_id = v_item.variant_id and location_id = v_po.location_id;
      end if;
    end loop;
  end if;

  update public.purchase_orders
  set status = 'cancelled', closed_at = now(), updated_at = now()
  where id = p_po_id
  returning * into v_po;

  return v_po;
end;
$$;

-- 6. Restrict EXECUTE on privileged SECURITY DEFINER RPCs to service_role only
revoke all on function public.adjust_inventory_stock(uuid, uuid, text, int, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.adjust_inventory_stock(uuid, uuid, text, int, text, uuid, text, text) to service_role;

revoke all on function public.reserve_variant_stock(uuid, uuid, int, text, uuid) from public, anon, authenticated;
revoke all on function public.reserve_variant_stock(uuid, uuid, int, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.reserve_variant_stock(uuid, uuid, int, text, uuid, text, text) to service_role;

revoke all on function public.release_variant_stock(uuid, uuid, int, text, uuid) from public, anon, authenticated;
revoke all on function public.release_variant_stock(uuid, uuid, int, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.release_variant_stock(uuid, uuid, int, text, uuid, text, text) to service_role;

revoke all on function public.cancel_purchase_order(uuid, uuid) from public, anon, authenticated;
grant execute on function public.cancel_purchase_order(uuid, uuid) to service_role;

-- ============================================================================
-- PART B: Orders, Payments, Fulfilment & Returns (PROMPT 004)
-- ============================================================================

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  idempotency_key text unique,
  customer_email text not null,
  customer_name text not null,
  customer_phone text,
  shipping_address jsonb not null default '{}'::jsonb,
  billing_address jsonb not null default '{}'::jsonb,
  status text not null default 'pending_payment' check (
    status in ('pending_payment', 'confirmed', 'partially_fulfilled', 'fulfilled', 'cancelled', 'refunded')
  ),
  payment_status text not null default 'unpaid' check (
    payment_status in ('unpaid', 'authorized', 'paid', 'failed', 'partially_refunded', 'refunded')
  ),
  payment_provider text default 'stripe',
  payment_intent_id text,
  discount_code text,
  subtotal_gbp numeric(10, 2) not null check (subtotal_gbp >= 0),
  discount_total_gbp numeric(10, 2) not null default 0 check (discount_total_gbp >= 0),
  shipping_total_gbp numeric(10, 2) not null default 0 check (shipping_total_gbp >= 0),
  vat_total_gbp numeric(10, 2) not null default 0 check (vat_total_gbp >= 0),
  total_gbp numeric(10, 2) not null check (total_gbp >= 0),
  currency text not null default 'GBP',
  reservation_expires_at timestamptz,
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_created on public.orders (created_at desc);
create index if not exists idx_orders_email on public.orders (customer_email);
create index if not exists idx_orders_status on public.orders (status, payment_status);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  location_id uuid references public.stock_locations(id) on delete restrict,
  -- Immutable historical snapshot at purchase time
  product_name text not null,
  variant_title text not null,
  sku text not null,
  unit_price_gbp numeric(10, 2) not null check (unit_price_gbp >= 0),
  unit_cost_gbp numeric(10, 2),
  tax_rate numeric(5, 4) not null default 0.2000,
  vat_amount_gbp numeric(10, 2) not null default 0,
  discount_amount_gbp numeric(10, 2) not null default 0,
  line_total_gbp numeric(10, 2) not null check (line_total_gbp >= 0),
  qty_ordered int not null check (qty_ordered > 0),
  qty_fulfilled int not null default 0 check (qty_fulfilled >= 0),
  qty_returned int not null default 0 check (qty_returned >= 0)
);

create index if not exists idx_order_items_order on public.order_items (order_id);

create table if not exists public.order_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null,
  provider_event_id text unique,
  payment_intent_id text,
  amount_gbp numeric(10, 2) not null,
  status text not null check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.order_fulfilments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  carrier text,
  tracking_number text,
  dispatched_at timestamptz not null default now(),
  fulfilled_by uuid references public.admin_users(id) on delete set null,
  notes text
);

create table if not exists public.order_fulfilment_items (
  id uuid primary key default gen_random_uuid(),
  fulfilment_id uuid not null references public.order_fulfilments(id) on delete cascade,
  order_item_id uuid not null references public.order_items(id) on delete cascade,
  qty_fulfilled int not null check (qty_fulfilled > 0)
);

create table if not exists public.order_returns (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  return_number text unique not null,
  status text not null default 'received' check (status in ('requested', 'approved', 'received', 'refunded', 'rejected')),
  reason text not null,
  refund_amount_gbp numeric(10, 2) not null default 0 check (refund_amount_gbp >= 0),
  processed_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.order_return_items (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references public.order_returns(id) on delete cascade,
  order_item_id uuid not null references public.order_items(id) on delete cascade,
  qty_returned int not null check (qty_returned > 0),
  disposition text not null check (disposition in ('restock', 'damaged', 'quarantined'))
);

-- RLS
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_payments enable row level security;
alter table public.order_fulfilments enable row level security;
alter table public.order_fulfilment_items enable row level security;
alter table public.order_returns enable row level security;
alter table public.order_return_items enable row level security;

create policy "Admin read orders" on public.orders
  for select using (public.admin_has_permission('orders:read'));

create policy "Admin read order_items" on public.order_items
  for select using (public.admin_has_permission('orders:read'));

create policy "Admin read order_payments" on public.order_payments
  for select using (public.admin_has_permission('orders:read'));

create policy "Admin read order_fulfilments" on public.order_fulfilments
  for select using (public.admin_has_permission('orders:read'));

create policy "Admin read order_fulfilment_items" on public.order_fulfilment_items
  for select using (public.admin_has_permission('orders:read'));

create policy "Admin read order_returns" on public.order_returns
  for select using (public.admin_has_permission('orders:read'));

create policy "Admin read order_return_items" on public.order_return_items
  for select using (public.admin_has_permission('orders:read'));
