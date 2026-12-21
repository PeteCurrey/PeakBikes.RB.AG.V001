-- Migration 0004: Inventory Ledger, Multi-Location Stock, Stocktakes, Suppliers & Purchase Orders
-- Depends on: 202612210001_admin_rbac_mfa_audit.sql, 202612210003_catalogue_merchandising.sql
-- Additive only: preserves all existing catalogue tables and columns.
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- 1. Stock Locations (multi-location ready; seeded with single default location)
create table if not exists public.stock_locations (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  address jsonb not null default '{}'::jsonb,
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.stock_locations (code, name, is_default, is_active)
values ('main-warehouse', 'Peak Bikes Main Warehouse & Workshop', true, true)
on conflict (code) do nothing;

-- 2. Variant-Level Inventory Levels per Location
create table if not exists public.inventory_levels (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  location_id uuid not null references public.stock_locations(id) on delete restrict,
  on_hand int not null default 0 check (on_hand >= 0),
  reserved int not null default 0 check (reserved >= 0),
  incoming int not null default 0 check (incoming >= 0),
  damaged int not null default 0 check (damaged >= 0),
  quarantined int not null default 0 check (quarantined >= 0),
  available_to_sell int generated always as (
    greatest(0, on_hand - reserved - damaged - quarantined)
  ) stored,
  reorder_point int not null default 2 check (reorder_point >= 0),
  reorder_quantity int not null default 5 check (reorder_quantity >= 1),
  last_counted_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (variant_id, location_id)
);

create index if not exists idx_inventory_levels_variant on public.inventory_levels (variant_id);
create index if not exists idx_inventory_levels_location on public.inventory_levels (location_id);

-- 3. Immutable Inventory Movement Ledger (Source of Truth)
create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  location_id uuid not null references public.stock_locations(id) on delete restrict,
  movement_type text not null check (movement_type in (
    'goods_received',
    'order_allocation',
    'order_cancellation',
    'customer_return',
    'supplier_return',
    'stock_correction',
    'stocktake_adjustment',
    'damaged',
    'quarantined',
    'transfer_out',
    'transfer_in'
  )),
  bucket text not null default 'on_hand' check (bucket in ('on_hand', 'reserved', 'incoming', 'damaged', 'quarantined')),
  qty_before int not null,
  qty_change int not null,
  qty_after int not null,
  reason text not null,
  reference_type text check (reference_type in ('order', 'purchase_order', 'stocktake', 'return', 'transfer', 'manual')),
  reference_id text,
  actor_id uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_inventory_movements_variant on public.inventory_movements (variant_id, created_at desc);
create index if not exists idx_inventory_movements_created on public.inventory_movements (created_at desc);

create or replace function public.prevent_inventory_movement_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'inventory_movements is append-only and cannot be updated or deleted';
end;
$$;

drop trigger if exists trg_inventory_movements_immutable on public.inventory_movements;
create trigger trg_inventory_movements_immutable
  before update or delete on public.inventory_movements
  for each row execute function public.prevent_inventory_movement_mutation();

-- 4. Stocktakes
create table if not exists public.stocktakes (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.stock_locations(id) on delete restrict,
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'in_progress', 'submitted', 'cancelled')),
  notes text,
  created_by uuid references public.admin_users(id) on delete set null,
  submitted_by uuid references public.admin_users(id) on delete set null,
  submitted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.stocktake_items (
  id uuid primary key default gen_random_uuid(),
  stocktake_id uuid not null references public.stocktakes(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  system_qty int not null,
  counted_qty int,
  discrepancy int generated always as (
    case when counted_qty is null then null else counted_qty - system_qty end
  ) stored,
  notes text,
  unique (stocktake_id, variant_id)
);

-- 5. Suppliers & Historical Costs
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  account_ref text,
  contact_name text,
  email text,
  phone text,
  website text,
  payment_terms text default 'Net 30',
  lead_time_days int not null default 7 check (lead_time_days >= 0),
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.supplier_products (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  supplier_sku text,
  last_cost_gbp numeric(10, 2) check (last_cost_gbp >= 0),
  min_order_qty int not null default 1 check (min_order_qty >= 1),
  is_preferred boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (supplier_id, variant_id)
);

create table if not exists public.supplier_cost_history (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  cost_gbp numeric(10, 2) not null check (cost_gbp >= 0),
  purchase_order_id uuid,
  recorded_at timestamptz not null default now()
);

-- 6. Purchase Orders & Partial Deliveries
create table if not exists public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_number text unique not null,
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  location_id uuid not null references public.stock_locations(id) on delete restrict,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'partially_received', 'received', 'cancelled')),
  expected_delivery_date date,
  notes text,
  created_by uuid references public.admin_users(id) on delete set null,
  submitted_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  purchase_order_id uuid not null references public.purchase_orders(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  qty_ordered int not null check (qty_ordered > 0),
  qty_received int not null default 0 check (qty_received >= 0),
  qty_backordered int generated always as (greatest(0, qty_ordered - qty_received)) stored,
  unit_cost_gbp numeric(10, 2) not null check (unit_cost_gbp >= 0),
  unique (purchase_order_id, variant_id)
);

-- 7. Transactional Concurrency-Safe Stock RPCs

-- 7a. Adjust stock & write ledger atomically
create or replace function public.adjust_inventory_stock(
  p_variant_id uuid,
  p_location_id uuid,
  p_movement_type text,
  p_qty_delta int,
  p_reason text,
  p_actor_id uuid,
  p_reference_type text default 'manual',
  p_reference_id text default null
)
returns public.inventory_levels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.inventory_levels;
  v_before int;
  v_after int;
begin
  insert into public.inventory_levels (variant_id, location_id)
  values (p_variant_id, p_location_id)
  on conflict (variant_id, location_id) do nothing;

  select * into v_row
  from public.inventory_levels
  where variant_id = p_variant_id and location_id = p_location_id
  for update;

  if p_movement_type = 'damaged' then
    v_before := v_row.damaged;
    v_after := v_before + p_qty_delta;
    if v_after < 0 then raise exception 'Insufficient damaged stock'; end if;
    update public.inventory_levels set damaged = v_after, updated_at = now() where id = v_row.id returning * into v_row;
    insert into public.inventory_movements (variant_id, location_id, movement_type, bucket, qty_before, qty_change, qty_after, reason, reference_type, reference_id, actor_id)
    values (p_variant_id, p_location_id, p_movement_type, 'damaged', v_before, p_qty_delta, v_after, p_reason, p_reference_type, p_reference_id, p_actor_id);
  elsif p_movement_type = 'quarantined' then
    v_before := v_row.quarantined;
    v_after := v_before + p_qty_delta;
    if v_after < 0 then raise exception 'Insufficient quarantined stock'; end if;
    update public.inventory_levels set quarantined = v_after, updated_at = now() where id = v_row.id returning * into v_row;
    insert into public.inventory_movements (variant_id, location_id, movement_type, bucket, qty_before, qty_change, qty_after, reason, reference_type, reference_id, actor_id)
    values (p_variant_id, p_location_id, p_movement_type, 'quarantined', v_before, p_qty_delta, v_after, p_reason, p_reference_type, p_reference_id, p_actor_id);
  else
    v_before := v_row.on_hand;
    v_after := v_before + p_qty_delta;
    if v_after < 0 then raise exception 'Stock on_hand cannot go negative'; end if;
    if v_after < (v_row.reserved + v_row.damaged + v_row.quarantined) and p_qty_delta < 0 then
      -- allow negative correction only if reserved isn't violated
      if v_after < v_row.reserved then raise exception 'Cannot reduce on_hand below reserved units'; end if;
    end if;
    update public.inventory_levels set on_hand = v_after, updated_at = now() where id = v_row.id returning * into v_row;
    insert into public.inventory_movements (variant_id, location_id, movement_type, bucket, qty_before, qty_change, qty_after, reason, reference_type, reference_id, actor_id)
    values (p_variant_id, p_location_id, p_movement_type, 'on_hand', v_before, p_qty_delta, v_after, p_reason, p_reference_type, p_reference_id, p_actor_id);
  end if;

  return v_row;
end;
$$;

-- 7b. Concurrency-safe order reservation (prevents overselling final unit)
create or replace function public.reserve_variant_stock(
  p_variant_id uuid,
  p_location_id uuid,
  p_qty int,
  p_order_id text,
  p_actor_id uuid default null
)
returns public.inventory_levels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.inventory_levels;
  v_available int;
begin
  if p_qty <= 0 then raise exception 'Reservation quantity must be positive'; end if;

  select * into v_row
  from public.inventory_levels
  where variant_id = p_variant_id and location_id = p_location_id
  for update;

  if not found then
    raise exception 'No inventory record for variant % at location %', p_variant_id, p_location_id;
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
    qty_before, qty_change, qty_after, reason, reference_type, reference_id, actor_id
  ) values (
    p_variant_id, p_location_id, 'order_allocation', 'reserved',
    v_row.reserved - p_qty, p_qty, v_row.reserved,
    'Order stock reservation', 'order', p_order_id, p_actor_id
  );

  return v_row;
end;
$$;

-- 7c. Release reservation on order cancellation
create or replace function public.release_variant_stock(
  p_variant_id uuid,
  p_location_id uuid,
  p_qty int,
  p_order_id text,
  p_actor_id uuid default null
)
returns public.inventory_levels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.inventory_levels;
  v_release int;
begin
  if p_qty <= 0 then raise exception 'Release quantity must be positive'; end if;

  select * into v_row
  from public.inventory_levels
  where variant_id = p_variant_id and location_id = p_location_id
  for update;

  if not found then raise exception 'Inventory record not found'; end if;

  v_release := least(p_qty, v_row.reserved);
  update public.inventory_levels
  set reserved = reserved - v_release, updated_at = now()
  where id = v_row.id
  returning * into v_row;

  insert into public.inventory_movements (
    variant_id, location_id, movement_type, bucket,
    qty_before, qty_change, qty_after, reason, reference_type, reference_id, actor_id
  ) values (
    p_variant_id, p_location_id, 'order_cancellation', 'reserved',
    v_row.reserved + v_release, -v_release, v_row.reserved,
    'Order cancelled — reservation released', 'order', p_order_id, p_actor_id
  );

  return v_row;
end;
$$;

-- 8. Row Level Security
alter table public.stock_locations enable row level security;
alter table public.inventory_levels enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.stocktakes enable row level security;
alter table public.stocktake_items enable row level security;
alter table public.suppliers enable row level security;
alter table public.supplier_products enable row level security;
alter table public.supplier_cost_history enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.purchase_order_items enable row level security;

create policy "Admin read stock_locations" on public.stock_locations
  for select using (public.admin_has_permission('inventory:read'));

create policy "Admin read inventory_levels" on public.inventory_levels
  for select using (public.admin_has_permission('inventory:read'));

create policy "Admin read inventory_movements" on public.inventory_movements
  for select using (public.admin_has_permission('inventory:read'));

create policy "Admin read stocktakes" on public.stocktakes
  for select using (public.admin_has_permission('inventory:read'));

create policy "Admin read stocktake_items" on public.stocktake_items
  for select using (public.admin_has_permission('inventory:read'));

create policy "Admin read suppliers" on public.suppliers
  for select using (public.admin_has_permission('suppliers:read'));

create policy "Admin read supplier_products" on public.supplier_products
  for select using (public.admin_has_permission('suppliers:read'));

create policy "Admin read supplier_cost_history" on public.supplier_cost_history
  for select using (public.admin_has_permission('products:cost_read'));

create policy "Admin read purchase_orders" on public.purchase_orders
  for select using (public.admin_has_permission('suppliers:read'));

create policy "Admin read purchase_order_items" on public.purchase_order_items
  for select using (public.admin_has_permission('suppliers:read'));
