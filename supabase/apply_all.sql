-- STOP: this is an old copy and lacks the newest migrations. Checkout and bookings would not work.
-- Use the files in supabase/migrations instead. This line stops the file from running by mistake.
do $$ begin raise exception 'apply_all.sql is out of date. Run the files in supabase/migrations instead.'; end $$;

-- Peak Bikes: Avorria Production Supabase Schema
-- Run in Supabase SQL Editor or via `supabase db push`

create extension if not exists "pgcrypto";

create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  logo_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  parent_slug text,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  brand_id uuid references public.brands(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  price_gbp numeric(10, 2) not null,
  compare_at_gbp numeric(10, 2),
  in_stock boolean not null default true,
  is_featured boolean not null default false,
  image_url text,
  gallery jsonb not null default '[]'::jsonb,
  specs jsonb not null default '{}'::jsonb,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text,
  message text not null,
  created_at timestamptz not null default now()
);

-- Row Level Security
alter table public.brands enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.inquiries enable row level security;

create policy "Public read brands" on public.brands for select using (true);
create policy "Public read categories" on public.categories for select using (true);
create policy "Public read products" on public.products for select using (true);
create policy "Public insert inquiries" on public.inquiries for insert with check (true);

-- Migration 0001: Admin RBAC, MFA Policy & Immutable Audit Logs
-- Depends on: supabase/schema.sql (pgcrypto extension)
-- Do NOT apply directly without reviewing docs/ and supabase/migrations/README.md.

create extension if not exists "pgcrypto";

-- 1. Roles
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  mfa_required boolean not null default false,
  is_system boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Granular Permissions
create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  module text not null,
  description text
);

-- 3. Role -> Permission mapping
create table if not exists public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

-- 4. Admin Users (linked 1:1 to auth.users)
create table if not exists public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  avatar_url text,
  is_active boolean not null default true,
  -- Optional per-user override; null means inherit from assigned roles
  mfa_required_override boolean,
  mfa_enrolled_at timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Admin User -> Role mapping
create table if not exists public.admin_user_roles (
  admin_user_id uuid not null references public.admin_users(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  assigned_by uuid references public.admin_users(id) on delete set null,
  assigned_at timestamptz not null default now(),
  primary key (admin_user_id, role_id)
);

-- 6. MFA Recovery & Lost-Device Events
create table if not exists public.admin_mfa_recovery_events (
  id uuid primary key default gen_random_uuid(),
  target_user_id uuid not null references public.admin_users(id) on delete cascade,
  performed_by uuid references public.admin_users(id) on delete set null,
  event_type text not null check (event_type in ('factor_reset', 'recovery_bypass_granted', 'recovery_completed')),
  reason text not null,
  created_at timestamptz not null default now()
);

-- 7. Immutable Audit Logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.admin_users(id) on delete set null,
  actor_email text not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  before_data jsonb,
  after_data jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs (entity_type, entity_id);
create index if not exists idx_audit_logs_actor on public.audit_logs (actor_id);

-- Enforce append-only immutability on audit_logs
create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs is append-only and cannot be updated or deleted';
end;
$$;

drop trigger if exists trg_audit_logs_immutable on public.audit_logs;
create trigger trg_audit_logs_immutable
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- 8. Admin Notifications
create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid references public.admin_users(id) on delete cascade,
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical')),
  title text not null,
  body text,
  action_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 9. Security Helper Functions
create or replace function public.auth_aal()
returns text
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1');
$$;

create or replace function public.admin_requires_mfa(target_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select u.mfa_required_override from public.admin_users u where u.id = target_uid),
    exists (
      select 1
      from public.admin_user_roles aur
      join public.roles r on r.id = aur.role_id
      where aur.admin_user_id = target_uid
        and r.mfa_required = true
    ),
    false
  );
$$;

create or replace function public.is_verified_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users u
    where u.id = auth.uid()
      and u.is_active = true
      and (
        not public.admin_requires_mfa(u.id)
        or public.auth_aal() = 'aal2'
      )
  );
$$;

create or replace function public.admin_has_permission(perm_key text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_verified_admin()
    and exists (
      select 1
      from public.admin_user_roles aur
      join public.role_permissions rp on rp.role_id = aur.role_id
      join public.permissions p on p.id = rp.permission_id
      where aur.admin_user_id = auth.uid()
        and p.key = perm_key
    );
$$;

-- 10. Row Level Security
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.admin_users enable row level security;
alter table public.admin_user_roles enable row level security;
alter table public.admin_mfa_recovery_events enable row level security;
alter table public.audit_logs enable row level security;
alter table public.admin_notifications enable row level security;

-- Admin users can read their own profile even at aal1 (needed during MFA enrollment/challenge)
create policy "Admin read own profile"
  on public.admin_users for select
  using (auth.uid() = id);

create policy "Verified admin read all profiles"
  on public.admin_users for select
  using (public.admin_has_permission('users:read'));

create policy "Verified admin read roles"
  on public.roles for select
  using (public.is_verified_admin());

create policy "Verified admin read permissions"
  on public.permissions for select
  using (public.is_verified_admin());

create policy "Verified admin read role_permissions"
  on public.role_permissions for select
  using (public.is_verified_admin());

create policy "Admin read own role assignments"
  on public.admin_user_roles for select
  using (auth.uid() = admin_user_id or public.admin_has_permission('users:read'));

create policy "Verified admin read audit_logs"
  on public.audit_logs for select
  using (public.admin_has_permission('audit:read'));

create policy "Admin read own notifications"
  on public.admin_notifications for select
  using (public.is_verified_admin() and (recipient_id is null or recipient_id = auth.uid()));

-- Migration 0002: Seed System Roles & Granular Permissions
-- Depends on: 202612210001_admin_rbac_mfa_audit.sql

insert into public.roles (slug, name, description, mfa_required, is_system) values
  ('owner', 'Owner / Super Administrator', 'Full unrestricted access across all modules, users, settings, and audit logs.', true, true),
  ('store_manager', 'Store Manager', 'Full operational management across catalogue, inventory, orders, customers, and CMS.', true, true),
  ('catalogue_manager', 'Product Catalogue Manager', 'Manage products, variants, cycling specs, categories, brands, and media. No cost or refund access.', false, true),
  ('inventory_manager', 'Inventory Manager', 'Manage stock levels, movements, stocktakes, suppliers, and purchase orders.', true, true),
  ('fulfilment_staff', 'Order Fulfilment Staff', 'Process orders, dispatch shipments, and handle approved returns.', true, true),
  ('marketing_seo_manager', 'Marketing and SEO Manager', 'Manage SEO Centre, CMS pages, homepage promos, blog/guides, discounts, and campaigns.', false, true),
  ('customer_service_manager', 'Customer Service Manager', 'Manage customers, leads, enquiries, support tickets, and reviews.', false, true),
  ('read_only', 'Reporting / Read Only', 'Read-only access to intelligence dashboards and reports.', false, true)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  mfa_required = excluded.mfa_required;

insert into public.permissions (key, module, description) values
  ('dashboard:read', 'overview', 'View executive dashboard and activity'),
  ('products:read', 'commerce', 'View products, variants, and cycling specs'),
  ('products:write', 'commerce', 'Create and edit products, variants, and media'),
  ('products:cost_read', 'commerce', 'View product and variant purchase costs'),
  ('products:cost_write', 'commerce', 'Edit product and variant purchase costs'),
  ('products:publish', 'commerce', 'Publish, unpublish, and archive products'),
  ('categories:write', 'commerce', 'Manage categories and brands'),
  ('inventory:read', 'commerce', 'View stock levels and movement ledger'),
  ('inventory:adjust', 'commerce', 'Record stock adjustments and stocktakes'),
  ('suppliers:read', 'commerce', 'View suppliers and supplier SKUs'),
  ('suppliers:write', 'commerce', 'Manage suppliers and purchase orders'),
  ('orders:read', 'commerce', 'View customer orders'),
  ('orders:fulfil', 'commerce', 'Pick, pack, and dispatch orders'),
  ('orders:refund', 'commerce', 'Issue order refunds and process returns'),
  ('customers:read', 'customers', 'View customer profiles and order history'),
  ('customers:write', 'customers', 'Edit customer profiles and notes'),
  ('leads:read', 'customers', 'View enquiries, leads, and support tickets'),
  ('leads:write', 'customers', 'Update lead statuses, assign, and reply'),
  ('reviews:moderate', 'customers', 'Approve or reject product reviews'),
  ('cms:read', 'website', 'View CMS pages, navigation, and media library'),
  ('cms:write', 'website', 'Edit CMS pages, homepage lockups, and media'),
  ('seo:read', 'growth', 'View SEO Centre and metadata'),
  ('seo:write', 'growth', 'Edit SEO metadata, canonicals, and redirects'),
  ('marketing:read', 'growth', 'View discounts, promotions, and campaigns'),
  ('marketing:write', 'growth', 'Create and edit discounts, promotions, and campaigns'),
  ('analytics:read', 'intelligence', 'View intelligence dashboards and reports'),
  ('users:read', 'configuration', 'View admin users and role assignments'),
  ('users:manage', 'configuration', 'Invite users, change roles, and reset MFA'),
  ('settings:read', 'configuration', 'View store, shipping, tax, and integration settings'),
  ('settings:manage', 'configuration', 'Edit store, shipping, tax, and integration settings'),
  ('audit:read', 'configuration', 'View immutable audit logs')
on conflict (key) do update set
  module = excluded.module,
  description = excluded.description;

-- Owner gets all permissions
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.slug = 'owner'
on conflict do nothing;

-- Store Manager: everything except users:manage and settings:manage
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key not in ('users:manage', 'settings:manage')
where r.slug = 'store_manager'
on conflict do nothing;

-- Product Catalogue Manager
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard:read', 'products:read', 'products:write', 'products:publish',
  'categories:write', 'cms:read', 'seo:read'
)
where r.slug = 'catalogue_manager'
on conflict do nothing;

-- Inventory Manager
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard:read', 'products:read', 'products:cost_read', 'products:cost_write',
  'inventory:read', 'inventory:adjust', 'suppliers:read', 'suppliers:write', 'analytics:read'
)
where r.slug = 'inventory_manager'
on conflict do nothing;

-- Order Fulfilment Staff
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard:read', 'products:read', 'inventory:read', 'orders:read', 'orders:fulfil', 'customers:read'
)
where r.slug = 'fulfilment_staff'
on conflict do nothing;

-- Marketing and SEO Manager
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard:read', 'products:read', 'products:write', 'cms:read', 'cms:write',
  'seo:read', 'seo:write', 'marketing:read', 'marketing:write', 'analytics:read'
)
where r.slug = 'marketing_seo_manager'
on conflict do nothing;

-- Customer Service Manager
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard:read', 'products:read', 'orders:read', 'orders:refund',
  'customers:read', 'customers:write', 'leads:read', 'leads:write', 'reviews:moderate'
)
where r.slug = 'customer_service_manager'
on conflict do nothing;

-- Reporting / Read Only
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard:read', 'products:read', 'inventory:read', 'orders:read',
  'customers:read', 'leads:read', 'seo:read', 'marketing:read', 'analytics:read'
)
where r.slug = 'read_only'
on conflict do nothing;

-- Migration 0003: Product Catalogue, Variants, Cycling Attributes & Merchandising
-- Depends on: supabase/schema.sql, 202612210001_admin_rbac_mfa_audit.sql
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- 1. Extend brands
alter table public.brands
  add column if not exists website_url text,
  add column if not exists sort_order int not null default 0,
  add column if not exists is_active boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

-- 2. Extend categories
alter table public.categories
  add column if not exists parent_id uuid references public.categories(id) on delete set null,
  add column if not exists description text,
  add column if not exists image_url text,
  add column if not exists sort_order int not null default 0,
  add column if not exists is_active boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

-- 3. Extend products
alter table public.products
  add column if not exists product_type text not null default 'bicycle'
    check (product_type in ('bicycle', 'component', 'accessory')),
  add column if not exists subtype text,
  add column if not exists status text not null default 'draft'
    check (status in ('draft', 'published', 'scheduled', 'archived')),
  add column if not exists published_at timestamptz,
  add column if not exists scheduled_publish_at timestamptz,
  add column if not exists tax_class text not null default 'standard_vat_20',
  add column if not exists short_description text,
  add column if not exists highlights jsonb not null default '[]'::jsonb,
  add column if not exists geometry jsonb not null default '{}'::jsonb,
  add column if not exists compatibility jsonb not null default '{}'::jsonb,
  add column if not exists tags text[] not null default '{}',
  add column if not exists merchandising_flags jsonb not null default '{}'::jsonb,
  add column if not exists promo_schedule jsonb not null default '{}'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_products_status on public.products (status);
create index if not exists idx_products_type on public.products (product_type, subtype);

-- 4. Multi-category assignment
create table if not exists public.product_categories (
  product_id uuid not null references public.products(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  is_primary boolean not null default false,
  primary key (product_id, category_id)
);

-- 5. Collections
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.collection_products (
  collection_id uuid not null references public.collections(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  sort_order int not null default 0,
  primary key (collection_id, product_id)
);

-- 6. Sellable Variants & SKUs
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text unique not null,
  barcode_gtin text,
  title text not null,
  option_values jsonb not null default '{}'::jsonb,
  price_gbp numeric(10, 2) not null check (price_gbp >= 0),
  compare_at_gbp numeric(10, 2),
  cost_price_gbp numeric(10, 2),
  weight_grams int,
  shipping_class text default 'standard',
  stock_count int not null default 0 check (stock_count >= 0),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_variants_product on public.product_variants (product_id);
create index if not exists idx_variants_sku on public.product_variants (sku);

-- 7. Product Media (Images & Video)
create table if not exists public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  storage_path text,
  url text not null,
  alt_text text,
  caption text,
  is_primary boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_media_product on public.product_media (product_id, sort_order);

-- 8. Downloadable Documents
create table if not exists public.product_documents (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  title text not null,
  doc_type text not null default 'manual' check (doc_type in ('manual', 'geometry_chart', 'warranty', 'spec_sheet')),
  url text not null,
  file_size_bytes bigint,
  created_at timestamptz not null default now()
);

-- 9. Related & Recommended Products
create table if not exists public.product_relations (
  product_id uuid not null references public.products(id) on delete cascade,
  related_product_id uuid not null references public.products(id) on delete cascade,
  relation_type text not null check (relation_type in ('related', 'recommended_accessory', 'upsell')),
  sort_order int not null default 0,
  primary key (product_id, related_product_id, relation_type)
);

-- 10. Row Level Security
alter table public.product_categories enable row level security;
alter table public.collections enable row level security;
alter table public.collection_products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_media enable row level security;
alter table public.product_documents enable row level security;
alter table public.product_relations enable row level security;

-- Public storefront read policies (only published products)
drop policy if exists "Public read products" on public.products;
create policy "Public read published products" on public.products
  for select using (
    status = 'published'
    or (status = 'scheduled' and scheduled_publish_at <= now())
    or public.admin_has_permission('products:read')
  );

create policy "Public read product_categories" on public.product_categories
  for select using (true);

create policy "Public read collections" on public.collections
  for select using (is_active = true or public.admin_has_permission('products:read'));

create policy "Public read collection_products" on public.collection_products
  for select using (true);

create policy "Public read active variants" on public.product_variants
  for select using (is_active = true or public.admin_has_permission('products:read'));

create policy "Public read product_media" on public.product_media
  for select using (true);

create policy "Public read product_documents" on public.product_documents
  for select using (true);

create policy "Public read product_relations" on public.product_relations
  for select using (true);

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

-- Migration 0007: Dedicated Leads Pipeline, Tasks, Communications, Consent & Privacy Requests
-- Depends on: 202612210006_atomic_orders_shipping_crm.sql
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- 1. Dedicated Leads Entity (connected to customers, originating inquiries, and converted orders)
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  lead_number text unique not null,
  customer_id uuid not null references public.customers(id) on delete cascade,
  originating_inquiry_id uuid references public.inquiries(id) on delete set null,
  lead_source text not null default 'website_enquiry',
  enquiry_type text not null default 'general' check (
    enquiry_type in ('general', 'bike_sizing', 'custom_build', 'finance', 'cycle_to_work', 'workshop', 'fleet')
  ),
  status text not null default 'new' check (
    status in ('new', 'contacted', 'qualified', 'quoted', 'negotiating', 'won', 'lost')
  ),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  assigned_to uuid references public.admin_users(id) on delete set null,
  estimated_value_gbp numeric(10, 2) check (estimated_value_gbp >= 0),
  next_follow_up_at timestamptz,
  won_lost_reason text,
  converted_order_id uuid references public.orders(id) on delete set null,
  converted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leads_customer on public.leads (customer_id);
create index if not exists idx_leads_status on public.leads (status, priority);
create index if not exists idx_leads_assigned on public.leads (assigned_to);

-- Link customer_quotes to leads
alter table public.customer_quotes
  add column if not exists lead_id uuid references public.leads(id) on delete set null;

-- 2. Lead Follow-up Tasks
create table if not exists public.lead_tasks (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  title text not null,
  due_at timestamptz,
  is_completed boolean not null default false,
  completed_at timestamptz,
  assigned_to uuid references public.admin_users(id) on delete set null,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Lead Communication History
create table if not exists public.lead_communications (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  direction text not null check (direction in ('inbound', 'outbound', 'internal_note')),
  channel text not null check (channel in ('email', 'phone', 'in_store', 'web_form', 'note')),
  subject text,
  body text not null,
  actor_id uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Granular Customer Consent Ledger (purpose, channel, source, timestamp, withdrawal)
create table if not exists public.customer_consents (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  purpose text not null check (purpose in ('marketing_email', 'sms_alerts', 'service_reminders', 'analytics')),
  channel text not null default 'web',
  source text not null,
  status text not null check (status in ('granted', 'withdrawn')),
  granted_at timestamptz,
  withdrawn_at timestamptz,
  recorded_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_customer_consents_customer on public.customer_consents (customer_id, purpose);

-- 5. Customer Data Access & Deletion Requests (UK GDPR)
create table if not exists public.customer_privacy_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  request_type text not null check (request_type in ('access_export', 'erasure')),
  status text not null default 'pending' check (status in ('pending', 'in_review', 'completed', 'rejected')),
  notes text,
  requested_at timestamptz not null default now(),
  completed_at timestamptz,
  processed_by uuid references public.admin_users(id) on delete set null
);

-- 6. Concurrency-Safe Customer Upsert RPC (prevents duplicate customers under race conditions)
create or replace function public.upsert_customer_safe(
  p_email text,
  p_first_name text default null,
  p_last_name text default null,
  p_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid;
begin
  insert into public.customers (email, first_name, last_name, phone)
  values (v_email, p_first_name, p_last_name, p_phone)
  on conflict (email) do update set
    first_name = coalesce(public.customers.first_name, excluded.first_name),
    last_name = coalesce(public.customers.last_name, excluded.last_name),
    phone = coalesce(public.customers.phone, excluded.phone),
    updated_at = now()
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.upsert_customer_safe(text, text, text, text) from public, anon, authenticated;
grant execute on function public.upsert_customer_safe(text, text, text, text) to service_role;

-- RLS
alter table public.leads enable row level security;
alter table public.lead_tasks enable row level security;
alter table public.lead_communications enable row level security;
alter table public.customer_consents enable row level security;
alter table public.customer_privacy_requests enable row level security;

create policy "Admin read leads" on public.leads for select using (public.admin_has_permission('leads:read'));
create policy "Admin read lead_tasks" on public.lead_tasks for select using (public.admin_has_permission('leads:read'));
create policy "Admin read lead_communications" on public.lead_communications for select using (public.admin_has_permission('leads:read'));
create policy "Admin read customer_consents" on public.customer_consents for select using (public.admin_has_permission('customers:read'));
create policy "Admin read customer_privacy_requests" on public.customer_privacy_requests for select using (public.admin_has_permission('customers:read'));

-- Migration 0008: Website CMS, Revisions, Navigation, SEO Metadata & Redirects (PROMPT 006)
-- Depends on: 202612210001, 202612210003, 202612210007
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- 1. CMS Pages (Standard, Landing Pages, Blog/Guides, Homepage Sections)
create table if not exists public.cms_pages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  page_type text not null default 'standard' check (
    page_type in ('standard', 'landing', 'blog', 'homepage_section')
  ),
  title text not null,
  excerpt text,
  content_json jsonb not null default '{}'::jsonb,
  hero_image_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  author_id uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cms_pages_status on public.cms_pages (status, page_type);

-- 2. CMS Revision History
create table if not exists public.cms_page_revisions (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.cms_pages(id) on delete cascade,
  revision_number int not null,
  title text not null,
  content_json jsonb not null default '{}'::jsonb,
  saved_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Navigation Menus
create table if not exists public.navigation_menus (
  id uuid primary key default gen_random_uuid(),
  location text unique not null check (location in ('header', 'footer')),
  items_json jsonb not null default '[]'::jsonb,
  updated_by uuid references public.admin_users(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 4. Polymorphic SEO Metadata (Products, Categories, Brands, CMS Pages, Global)
create table if not exists public.seo_metadata (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('product', 'category', 'brand', 'page', 'global')),
  entity_id text not null,
  meta_title text,
  meta_description text,
  canonical_url text,
  og_image_url text,
  robots_index boolean not null default true,
  robots_follow boolean not null default true,
  schema_json jsonb not null default '{}'::jsonb,
  updated_by uuid references public.admin_users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (entity_type, entity_id)
);

-- 5. URL Redirects (301 / 302)
create table if not exists public.url_redirects (
  id uuid primary key default gen_random_uuid(),
  source_path text unique not null,
  target_path text not null,
  status_code int not null default 301 check (status_code in (301, 302)),
  is_active boolean not null default true,
  hit_count int not null default 0,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- RLS
alter table public.cms_pages enable row level security;
alter table public.cms_page_revisions enable row level security;
alter table public.navigation_menus enable row level security;
alter table public.seo_metadata enable row level security;
alter table public.url_redirects enable row level security;

create policy "Public read published cms_pages" on public.cms_pages
  for select using (status = 'published' or public.admin_has_permission('cms:read'));

create policy "Admin read cms_page_revisions" on public.cms_page_revisions
  for select using (public.admin_has_permission('cms:read'));

create policy "Public read navigation_menus" on public.navigation_menus
  for select using (true);

create policy "Public read seo_metadata" on public.seo_metadata
  for select using (true);

create policy "Public read active url_redirects" on public.url_redirects
  for select using (is_active = true or public.admin_has_permission('seo:read'));

-- Migration 0009: CRM Customer Protection, CMS Blocks/Scheduling, SEO Audits & Marketing (PROMPT 006/007)
-- Depends on: 202612210007_crm_leads_consent_privacy.sql, 202612210008_cms_seo_redirects.sql
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- 1. Harden upsert_customer_safe: unauthenticated contexts NEVER overwrite existing customer PII
create or replace function public.upsert_customer_safe(
  p_email text,
  p_first_name text default null,
  p_last_name text default null,
  p_phone text default null,
  p_is_verified_context boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid;
begin
  insert into public.customers (email, first_name, last_name, phone)
  values (v_email, p_first_name, p_last_name, p_phone)
  on conflict (email) do update set
    first_name = case
      when p_is_verified_context then coalesce(excluded.first_name, public.customers.first_name)
      else public.customers.first_name
    end,
    last_name = case
      when p_is_verified_context then coalesce(excluded.last_name, public.customers.last_name)
      else public.customers.last_name
    end,
    phone = case
      when p_is_verified_context then coalesce(excluded.phone, public.customers.phone)
      else public.customers.phone
    end,
    updated_at = now()
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.upsert_customer_safe(text, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.upsert_customer_safe(text, text, text, text, boolean) to service_role;

-- 2. Extend CMS Pages for scheduled publishing & reusable content blocks
alter table public.cms_pages
  drop constraint if exists cms_pages_status_check;

alter table public.cms_pages
  add constraint cms_pages_status_check
  check (status in ('draft', 'scheduled', 'published', 'archived'));

alter table public.cms_pages
  add column if not exists scheduled_publish_at timestamptz,
  add column if not exists blocks_json jsonb not null default '[]'::jsonb;

-- 3. SEO Audit History
create table if not exists public.seo_audit_history (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id text not null,
  health_score int not null check (health_score >= 0 and health_score <= 100),
  issues jsonb not null default '[]'::jsonb,
  source text not null default 'local_check' check (source in ('local_check', 'pagespeed_api', 'gsc_api')),
  audited_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Marketing, Discounts, Promotions & Campaigns (PROMPT 007)
create table if not exists public.discounts (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title text not null,
  discount_type text not null check (discount_type in ('percentage', 'fixed_gbp', 'free_shipping')),
  value numeric(10, 2) not null check (value >= 0),
  min_order_gbp numeric(10, 2) not null default 0 check (min_order_gbp >= 0),
  max_uses int check (max_uses is null or max_uses > 0),
  uses_count int not null default 0 check (uses_count >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  channel text not null default 'onsite' check (channel in ('onsite', 'email', 'social', 'ppc', 'affiliate')),
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'active', 'ended', 'paused')),
  budget_gbp numeric(10, 2) check (budget_gbp >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  notes text,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS
alter table public.seo_audit_history enable row level security;
alter table public.discounts enable row level security;
alter table public.campaigns enable row level security;

create policy "Admin read seo_audit_history" on public.seo_audit_history
  for select using (public.admin_has_permission('seo:read'));

create policy "Admin read discounts" on public.discounts
  for select using (public.admin_has_permission('marketing:read'));

create policy "Admin read campaigns" on public.campaigns
  for select using (public.admin_has_permission('marketing:read'));

-- Migration 0010: CRM Function Split, Atomic Marketing Engine & Scheduled CMS (PROMPT 007/008)
-- Depends on: 202612210009_crm_protection_cms_seo_marketing.sql
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: CRM Security — Separate Unverified Enquiry Linking from Verified Updates
-- ============================================================================

drop function if exists public.upsert_customer_safe(text, text, text, text, boolean);

-- Unauthenticated enquiry linker: NEVER accepts a verified flag and NEVER overwrites existing PII
create or replace function public.link_unverified_enquiry_customer(
  p_email text,
  p_first_name text default null,
  p_last_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid;
begin
  select id into v_id from public.customers where email = v_email;
  if found then
    return v_id;
  end if;

  insert into public.customers (email, first_name, last_name, marketing_opt_in)
  values (v_email, p_first_name, p_last_name, false)
  on conflict (email) do nothing
  returning id into v_id;

  if v_id is null then
    select id into v_id from public.customers where email = v_email;
  end if;

  return v_id;
end;
$$;

-- Verified customer upsert: strictly for authenticated/admin/checkout server contexts
create or replace function public.upsert_verified_customer(
  p_email text,
  p_first_name text default null,
  p_last_name text default null,
  p_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid;
begin
  insert into public.customers (email, first_name, last_name, phone)
  values (v_email, p_first_name, p_last_name, p_phone)
  on conflict (email) do update set
    first_name = coalesce(excluded.first_name, public.customers.first_name),
    last_name = coalesce(excluded.last_name, public.customers.last_name),
    phone = coalesce(excluded.phone, public.customers.phone),
    updated_at = now()
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.link_unverified_enquiry_customer(text, text, text) from public, anon, authenticated;
grant execute on function public.link_unverified_enquiry_customer(text, text, text) to service_role;

revoke all on function public.upsert_verified_customer(text, text, text, text) from public, anon, authenticated;
grant execute on function public.upsert_verified_customer(text, text, text, text) to service_role;

-- ============================================================================
-- PART B: Scheduled CMS Publishing Helper
-- ============================================================================

create or replace function public.process_scheduled_cms_publications()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  update public.cms_pages
  set status = 'published', published_at = now(), updated_at = now()
  where status = 'scheduled'
    and scheduled_publish_at is not null
    and scheduled_publish_at <= now();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.process_scheduled_cms_publications() from public, anon, authenticated;
grant execute on function public.process_scheduled_cms_publications() to service_role;

-- ============================================================================
-- PART C: PROMPT 007 Complete Marketing Engine
-- ============================================================================

alter table public.discounts
  drop constraint if exists discounts_discount_type_check;

alter table public.discounts
  add constraint discounts_discount_type_check
  check (discount_type in ('percentage', 'fixed_gbp', 'free_shipping', 'multi_buy', 'bundle'));

alter table public.discounts
  add column if not exists scope text not null default 'basket'
    check (scope in ('basket', 'product', 'brand', 'category', 'customer_voucher')),
  add column if not exists target_ids text[] not null default '{}',
  add column if not exists excluded_product_ids text[] not null default '{}',
  add column if not exists excluded_category_ids text[] not null default '{}',
  add column if not exists per_customer_limit int check (per_customer_limit is null or per_customer_limit > 0),
  add column if not exists is_stackable boolean not null default false,
  add column if not exists customer_segment text not null default 'all'
    check (customer_segment in ('all', 'first_time', 'repeat', 'high_value', 'specific_customer')),
  add column if not exists allowed_customer_emails text[] not null default '{}',
  add column if not exists bundle_config jsonb not null default '{}'::jsonb;

create table if not exists public.discount_redemptions (
  id uuid primary key default gen_random_uuid(),
  discount_id uuid not null references public.discounts(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  customer_email text not null,
  discount_amount_gbp numeric(10, 2) not null check (discount_amount_gbp >= 0),
  redeemed_at timestamptz not null default now(),
  unique (discount_id, order_id)
);

-- Transactional atomic discount redemption (prevents concurrent over-redemption)
create or replace function public.redeem_discount_atomic(
  p_discount_id uuid,
  p_order_id uuid,
  p_customer_email text,
  p_discount_amount_gbp numeric
)
returns public.discounts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_disc public.discounts;
  v_email text := lower(trim(p_customer_email));
  v_cust_uses int;
begin
  select * into v_disc
  from public.discounts
  where id = p_discount_id
  for update;

  if not found or not v_disc.is_active then
    raise exception 'Discount code is not active';
  end if;

  if v_disc.starts_at is not null and v_disc.starts_at > now() then
    raise exception 'Discount code is not yet active';
  end if;

  if v_disc.ends_at is not null and v_disc.ends_at < now() then
    raise exception 'Discount code has expired';
  end if;

  if exists (select 1 from public.discount_redemptions where discount_id = p_discount_id and order_id = p_order_id) then
    return v_disc;
  end if;

  if v_disc.max_uses is not null and v_disc.uses_count >= v_disc.max_uses then
    raise exception 'Discount usage limit reached';
  end if;

  if v_disc.per_customer_limit is not null then
    select count(*) into v_cust_uses
    from public.discount_redemptions
    where discount_id = p_discount_id and customer_email = v_email;
    if v_cust_uses >= v_disc.per_customer_limit then
      raise exception 'Per-customer discount limit reached';
    end if;
  end if;

  insert into public.discount_redemptions (discount_id, order_id, customer_email, discount_amount_gbp)
  values (p_discount_id, p_order_id, v_email, p_discount_amount_gbp);

  update public.discounts
  set uses_count = uses_count + 1, updated_at = now()
  where id = p_discount_id
  returning * into v_disc;

  return v_disc;
end;
$$;

revoke all on function public.redeem_discount_atomic(uuid, uuid, text, numeric) from public, anon, authenticated;
grant execute on function public.redeem_discount_atomic(uuid, uuid, text, numeric) to service_role;

alter table public.campaigns
  add column if not exists landing_page_id uuid references public.cms_pages(id) on delete set null,
  add column if not exists product_ids text[] not null default '{}',
  add column if not exists category_ids text[] not null default '{}';

create table if not exists public.marketing_automations (
  id uuid primary key default gen_random_uuid(),
  trigger_type text not null check (
    trigger_type in (
      'abandoned_basket',
      'back_in_stock',
      'post_purchase',
      'review_request',
      'customer_reactivation',
      'promotional_campaign'
    )
  ),
  name text not null,
  is_enabled boolean not null default false,
  requires_marketing_consent boolean not null default true,
  delay_minutes int not null default 60 check (delay_minutes >= 0),
  template_subject text,
  updated_by uuid references public.admin_users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.back_in_stock_subscriptions (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  email text not null,
  customer_id uuid references public.customers(id) on delete set null,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (variant_id, email)
);

-- RLS
alter table public.discount_redemptions enable row level security;
alter table public.marketing_automations enable row level security;
alter table public.back_in_stock_subscriptions enable row level security;

create policy "Admin read discount_redemptions" on public.discount_redemptions
  for select using (public.admin_has_permission('marketing:read'));

create policy "Admin read marketing_automations" on public.marketing_automations
  for select using (public.admin_has_permission('marketing:read'));

create policy "Admin read back_in_stock" on public.back_in_stock_subscriptions
  for select using (public.admin_has_permission('marketing:read'));

-- Migration 0011: Discount Redemption Lifecycle, Automation Queue, CMS Scheduler Logs & Saved BI Reports
-- Depends on: 202612210010_marketing_engine_cms_seo_bi.sql
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Discount Redemption Lifecycle (reserved -> redeemed -> released)
-- ============================================================================

alter table public.discount_redemptions
  add column if not exists status text not null default 'reserved'
    check (status in ('reserved', 'redeemed', 'released')),
  add column if not exists reserved_at timestamptz not null default now(),
  add column if not exists released_at timestamptz,
  add column if not exists restore_on_refund boolean not null default false;

alter table public.discount_redemptions
  alter column redeemed_at drop not null,
  alter column redeemed_at drop default;

-- 1. Reserve discount atomically during checkout
create or replace function public.reserve_discount_atomic(
  p_discount_id uuid,
  p_order_id uuid,
  p_customer_email text,
  p_discount_amount_gbp numeric
)
returns public.discounts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_disc public.discounts;
  v_email text := lower(trim(p_customer_email));
  v_cust_uses int;
begin
  select * into v_disc
  from public.discounts
  where id = p_discount_id
  for update;

  if not found or not v_disc.is_active then
    raise exception 'Discount code is not active';
  end if;

  if v_disc.starts_at is not null and v_disc.starts_at > now() then
    raise exception 'Discount code is not yet active';
  end if;

  if v_disc.ends_at is not null and v_disc.ends_at < now() then
    raise exception 'Discount code has expired';
  end if;

  if exists (
    select 1 from public.discount_redemptions
    where discount_id = p_discount_id and order_id = p_order_id
  ) then
    return v_disc;
  end if;

  if v_disc.max_uses is not null and v_disc.uses_count >= v_disc.max_uses then
    raise exception 'Discount usage limit reached';
  end if;

  if v_disc.per_customer_limit is not null then
    select count(*) into v_cust_uses
    from public.discount_redemptions
    where discount_id = p_discount_id
      and customer_email = v_email
      and status in ('reserved', 'redeemed');
    if v_cust_uses >= v_disc.per_customer_limit then
      raise exception 'Per-customer discount limit reached';
    end if;
  end if;

  insert into public.discount_redemptions (
    discount_id, order_id, customer_email, discount_amount_gbp, status, reserved_at
  ) values (
    p_discount_id, p_order_id, v_email, p_discount_amount_gbp, 'reserved', now()
  );

  update public.discounts
  set uses_count = uses_count + 1, updated_at = now()
  where id = p_discount_id
  returning * into v_disc;

  return v_disc;
end;
$$;

-- 2. Confirm discount redemption after payment webhook succeeds (idempotent)
create or replace function public.confirm_discount_redemption(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.discount_redemptions
  set status = 'redeemed', redeemed_at = coalesce(redeemed_at, now())
  where order_id = p_order_id
    and status = 'reserved';
end;
$$;

-- 3. Release reserved discount on failed payment / expiry / cancellation (idempotent)
create or replace function public.release_discount_reservation(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_red record;
begin
  for v_red in
    select id, discount_id
    from public.discount_redemptions
    where order_id = p_order_id
      and status = 'reserved'
    for update
  loop
    update public.discount_redemptions
    set status = 'released', released_at = now()
    where id = v_red.id;

    update public.discounts
    set uses_count = greatest(0, uses_count - 1), updated_at = now()
    where id = v_red.discount_id;
  end loop;
end;
$$;

-- Update expiry processor to also release discount reservations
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

    perform public.release_discount_reservation(v_order.id);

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

revoke all on function public.reserve_discount_atomic(uuid, uuid, text, numeric) from public, anon, authenticated;
grant execute on function public.reserve_discount_atomic(uuid, uuid, text, numeric) to service_role;

revoke all on function public.confirm_discount_redemption(uuid) from public, anon, authenticated;
grant execute on function public.confirm_discount_redemption(uuid) to service_role;

revoke all on function public.release_discount_reservation(uuid) from public, anon, authenticated;
grant execute on function public.release_discount_reservation(uuid) to service_role;

-- ============================================================================
-- PART B: CMS Scheduled Execution Logs & Marketing Automation Queue
-- ============================================================================

create table if not exists public.cms_scheduled_jobs (
  id uuid primary key default gen_random_uuid(),
  run_at timestamptz not null default now(),
  published_count int not null default 0,
  status text not null check (status in ('succeeded', 'failed')),
  error_message text,
  retried_from_id uuid references public.cms_scheduled_jobs(id) on delete set null
);

create table if not exists public.automation_queue (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text unique not null,
  trigger_type text not null,
  customer_id uuid references public.customers(id) on delete set null,
  recipient_email text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (
    status in ('pending', 'processing', 'sent', 'skipped_no_consent', 'failed')
  ),
  attempts int not null default 0,
  max_attempts int not null default 3,
  next_retry_at timestamptz not null default now(),
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_automation_queue_pending
  on public.automation_queue (status, next_retry_at)
  where status in ('pending', 'failed');

-- ============================================================================
-- PART C: Saved BI Report Configurations (PROMPT 008)
-- ============================================================================

create table if not exists public.saved_reports (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  report_type text not null check (
    report_type in ('executive', 'sales', 'products', 'inventory', 'customers', 'marketing', 'seo')
  ),
  filters_json jsonb not null default '{}'::jsonb,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- RLS
alter table public.cms_scheduled_jobs enable row level security;
alter table public.automation_queue enable row level security;
alter table public.saved_reports enable row level security;

create policy "Admin read cms_scheduled_jobs" on public.cms_scheduled_jobs
  for select using (public.admin_has_permission('cms:read'));

create policy "Admin read automation_queue" on public.automation_queue
  for select using (public.admin_has_permission('marketing:read'));

create policy "Admin read saved_reports" on public.saved_reports
  for select using (public.admin_has_permission('analytics:read'));

-- Migration 0012: SECURITY DEFINER Hardening (SET search_path = ''), Integrations & Webhooks (PROMPT 009)
-- Depends on: 202612210001 through 202612210011
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Harden SECURITY DEFINER functions with SET search_path = ''
-- ============================================================================

create or replace function public.admin_requires_mfa(target_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select u.mfa_required_override from public.admin_users u where u.id = target_uid),
    exists (
      select 1
      from public.admin_user_roles aur
      join public.roles r on r.id = aur.role_id
      where aur.admin_user_id = target_uid
        and r.mfa_required = true
    ),
    false
  );
$$;

create or replace function public.is_verified_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users u
    where u.id = auth.uid()
      and u.is_active = true
      and (
        not public.admin_requires_mfa(u.id)
        or coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      )
  );
$$;

create or replace function public.admin_has_permission(perm_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_verified_admin()
    and exists (
      select 1
      from public.admin_user_roles aur
      join public.role_permissions rp on rp.role_id = aur.role_id
      join public.permissions p on p.id = rp.permission_id
      where aur.admin_user_id = auth.uid()
        and p.key = perm_key
    );
$$;

create or replace function public.link_unverified_enquiry_customer(
  p_email text,
  p_first_name text default null,
  p_last_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid;
begin
  select id into v_id from public.customers where email = v_email;
  if found then
    return v_id;
  end if;

  insert into public.customers (email, first_name, last_name, marketing_opt_in)
  values (v_email, p_first_name, p_last_name, false)
  on conflict (email) do nothing
  returning id into v_id;

  if v_id is null then
    select id into v_id from public.customers where email = v_email;
  end if;

  return v_id;
end;
$$;

create or replace function public.upsert_verified_customer(
  p_email text,
  p_first_name text default null,
  p_last_name text default null,
  p_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid;
begin
  insert into public.customers (email, first_name, last_name, phone)
  values (v_email, p_first_name, p_last_name, p_phone)
  on conflict (email) do update set
    first_name = coalesce(excluded.first_name, public.customers.first_name),
    last_name = coalesce(excluded.last_name, public.customers.last_name),
    phone = coalesce(excluded.phone, public.customers.phone),
    updated_at = now()
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.process_scheduled_cms_publications()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  update public.cms_pages
  set status = 'published', published_at = now(), updated_at = now()
  where status = 'scheduled'
    and scheduled_publish_at is not null
    and scheduled_publish_at <= now();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function public.confirm_discount_redemption(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.discount_redemptions
  set status = 'redeemed', redeemed_at = coalesce(redeemed_at, now())
  where order_id = p_order_id
    and status = 'reserved';
end;
$$;

create or replace function public.release_discount_reservation(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_red record;
begin
  for v_red in
    select id, discount_id
    from public.discount_redemptions
    where order_id = p_order_id
      and status = 'reserved'
    for update
  loop
    update public.discount_redemptions
    set status = 'released', released_at = now()
    where id = v_red.id;

    update public.discounts
    set uses_count = greatest(0, uses_count - 1), updated_at = now()
    where id = v_red.discount_id;
  end loop;
end;
$$;

-- Safe multi-worker job claiming for automation_queue
create or replace function public.claim_pending_automations(p_limit int default 50)
returns setof public.automation_queue
language sql
security definer
set search_path = ''
as $$
  with claimed as (
    select id
    from public.automation_queue
    where status in ('pending', 'failed')
      and next_retry_at <= now()
      and attempts < max_attempts
    order by next_retry_at asc
    limit p_limit
    for update skip locked
  )
  update public.automation_queue q
  set status = 'processing', updated_at = now()
  from claimed
  where q.id = claimed.id
  returning q.*;
$$;

revoke all on function public.claim_pending_automations(int) from public, anon, authenticated;
grant execute on function public.claim_pending_automations(int) to service_role;

-- ============================================================================
-- PART B: PROMPT 009 Integrations Registry & Webhook Event Reliability
-- ============================================================================

create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  category text not null check (
    category in ('payments', 'communications', 'google', 'shipping', 'product_data', 'marketing')
  ),
  name text not null,
  status text not null default 'awaiting_credentials' check (
    status in ('connected', 'awaiting_credentials', 'error', 'disabled')
  ),
  required_env_vars text[] not null default '{}',
  config_json jsonb not null default '{}'::jsonb,
  last_synced_at timestamptz,
  last_error text,
  updated_by uuid references public.admin_users(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.integrations (key, category, name, status, required_env_vars) values
  ('stripe', 'payments', 'Stripe Payments & Refunds', 'awaiting_credentials', '{STRIPE_SECRET_KEY,NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,STRIPE_WEBHOOK_SECRET}'),
  ('resend', 'communications', 'Resend Transactional Email', 'awaiting_credentials', '{RESEND_API_KEY}'),
  ('newsletter', 'communications', 'Newsletter & Subscriber Sync', 'awaiting_credentials', '{RESEND_API_KEY}'),
  ('google_search_console', 'google', 'Google Search Console', 'awaiting_credentials', '{GOOGLE_GSC_CLIENT_EMAIL,GOOGLE_GSC_PRIVATE_KEY}'),
  ('google_analytics_4', 'google', 'Google Analytics 4', 'awaiting_credentials', '{NEXT_PUBLIC_GA_MEASUREMENT_ID}'),
  ('google_merchant_center', 'google', 'Google Merchant Center', 'awaiting_credentials', '{GOOGLE_MERCHANT_ID}'),
  ('pagespeed_insights', 'google', 'PageSpeed Insights API', 'awaiting_credentials', '{GOOGLE_PAGESPEED_API_KEY}'),
  ('shipping_carrier', 'shipping', 'UK Carrier & Label API (DPD / Royal Mail)', 'awaiting_credentials', '{CARRIER_API_KEY}'),
  ('product_csv_gtin', 'product_data', 'CSV Import / Export & Barcode GTIN', 'connected', '{}'),
  ('supplier_feeds', 'product_data', 'Supplier Product Feeds', 'awaiting_credentials', '{SUPPLIER_FEED_URL}'),
  ('ad_conversion_tracking', 'marketing', 'Advertising Conversion Tracking', 'awaiting_credentials', '{META_PIXEL_ID,GOOGLE_ADS_ID}')
on conflict (key) do nothing;

create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  event_type text not null,
  signature_verified boolean not null default false,
  status text not null default 'received' check (status in ('received', 'processed', 'duplicate', 'failed')),
  attempts int not null default 1,
  last_error text,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, event_id)
);

create index if not exists idx_webhook_events_created on public.webhook_events (created_at desc);

-- RLS
alter table public.integrations enable row level security;
alter table public.webhook_events enable row level security;

create policy "Admin read integrations" on public.integrations
  for select using (public.admin_has_permission('settings:read'));

create policy "Admin read webhook_events" on public.webhook_events
  for select using (public.admin_has_permission('settings:read'));

-- Migration 0013: Complete SET search_path = '' Hardening for Inventory, Order & Discount RPCs
-- Depends on: 202612210012_security_definer_hardening_integrations.sql
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

alter function public.adjust_inventory_stock(uuid, uuid, text, int, text, uuid, text, text)
  set search_path = '';

alter function public.reserve_variant_stock(uuid, uuid, int, text, uuid, text, text)
  set search_path = '';

alter function public.release_variant_stock(uuid, uuid, int, text, uuid, text, text)
  set search_path = '';

alter function public.cancel_purchase_order(uuid, uuid)
  set search_path = '';

alter function public.reserve_order_stock(uuid, jsonb, uuid, text)
  set search_path = '';

alter function public.release_expired_order_reservations(int)
  set search_path = '';

alter function public.reserve_discount_atomic(uuid, uuid, text, numeric)
  set search_path = '';

-- Re-verify strict service_role EXECUTE grants
revoke all on function public.adjust_inventory_stock(uuid, uuid, text, int, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.adjust_inventory_stock(uuid, uuid, text, int, text, uuid, text, text) to service_role;

revoke all on function public.reserve_variant_stock(uuid, uuid, int, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.reserve_variant_stock(uuid, uuid, int, text, uuid, text, text) to service_role;

revoke all on function public.release_variant_stock(uuid, uuid, int, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.release_variant_stock(uuid, uuid, int, text, uuid, text, text) to service_role;

revoke all on function public.cancel_purchase_order(uuid, uuid) from public, anon, authenticated;
grant execute on function public.cancel_purchase_order(uuid, uuid) to service_role;

revoke all on function public.reserve_order_stock(uuid, jsonb, uuid, text) from public, anon, authenticated;
grant execute on function public.reserve_order_stock(uuid, jsonb, uuid, text) to service_role;

revoke all on function public.release_expired_order_reservations(int) from public, anon, authenticated;
grant execute on function public.release_expired_order_reservations(int) to service_role;

revoke all on function public.reserve_discount_atomic(uuid, uuid, text, numeric) from public, anon, authenticated;
grant execute on function public.reserve_discount_atomic(uuid, uuid, text, numeric) to service_role;

-- Migration 0014: Final SECURITY DEFINER & Search-Path Audit Cleanup (PROMPT 010)
-- Depends on: 202612210013_complete_search_path_hardening.sql
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- 1. Drop superseded redeem_discount_atomic (replaced by reserve_discount_atomic + confirm_discount_redemption)
drop function if exists public.redeem_discount_atomic(uuid, uuid, text, numeric);

-- 2. Harden remaining helper/trigger functions with SET search_path = ''
alter function public.auth_aal() set search_path = '';
alter function public.prevent_audit_log_mutation() set search_path = '';
alter function public.prevent_inventory_movement_mutation() set search_path = '';

-- 3. Confirm RLS helper functions are callable by authenticated (needed for RLS policy evaluation)
--    while all mutating RPCs are strictly restricted to service_role only.
revoke all on function public.admin_requires_mfa(uuid) from public, anon;
grant execute on function public.admin_requires_mfa(uuid) to authenticated, service_role;

revoke all on function public.is_verified_admin() from public, anon;
grant execute on function public.is_verified_admin() to authenticated, service_role;

revoke all on function public.admin_has_permission(text) from public, anon;
grant execute on function public.admin_has_permission(text) to authenticated, service_role;

-- Migration 0015: Security Remediation 001A (Cost-Price Isolation & Private Document Storage)
-- Depends on: 202612210001 through 202612210014
-- Do NOT apply directly to production without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Wholesale Cost-Price Column Isolation
-- Prevents anon and authenticated roles from querying cost_price_gbp or
-- unit_cost_gbp via PostgREST/RLS while preserving public catalogue reads and
-- service_role / verified admin RBAC access.
-- ============================================================================

revoke select on public.product_variants from anon, authenticated;
grant select (
  id,
  product_id,
  sku,
  barcode_gtin,
  title,
  option_values,
  price_gbp,
  compare_at_gbp,
  weight_grams,
  shipping_class,
  stock_count,
  is_active,
  sort_order,
  created_at,
  updated_at
) on public.product_variants to anon, authenticated;

revoke select on public.order_items from anon, authenticated;
grant select (
  id,
  order_id,
  product_id,
  variant_id,
  location_id,
  product_name,
  variant_title,
  sku,
  unit_price_gbp,
  tax_rate,
  vat_amount_gbp,
  discount_amount_gbp,
  line_total_gbp,
  qty_ordered,
  qty_fulfilled,
  qty_returned
) on public.order_items to authenticated;

-- Defence-in-depth: ensure supplier/PO cost tables are never readable by anon
revoke all on public.supplier_products from anon;
revoke all on public.supplier_cost_history from anon;
revoke all on public.purchase_order_items from anon;

-- ============================================================================
-- PART B: Private Customer Document Storage & Order Documents Registry
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'customer-documents',
  'customer-documents',
  false,
  10485760,
  array['application/pdf', 'image/png', 'image/jpeg']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf', 'image/png', 'image/jpeg'];

create table if not exists public.order_documents (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  doc_type text not null check (doc_type in ('invoice', 'receipt', 'credit_note', 'warranty_certificate')),
  storage_bucket text not null default 'customer-documents' check (storage_bucket = 'customer-documents'),
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null default 'application/pdf',
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 10485760),
  uploaded_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_documents_order on public.order_documents (order_id);
create index if not exists idx_order_documents_customer on public.order_documents (customer_id);

alter table public.order_documents enable row level security;

create policy "Admin read order_documents" on public.order_documents
  for select using (public.admin_has_permission('orders:read'));

-- Storage RLS: zero public/anon access to customer-documents; admin read only
-- (Customer ownership RLS will be added alongside customers.auth_user_id in CD002)
drop policy if exists "Admin read customer-documents" on storage.objects;
create policy "Admin read customer-documents" on storage.objects
  for select
  using (
    bucket_id = 'customer-documents'
    and public.admin_has_permission('orders:read')
  );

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

-- Migration 0017: Customer Services Expansion (Returns & Refunds, Support Centre, Documents & Notifications)
-- Depends on: 202612210001 through 202612210016
-- Do NOT apply directly to production without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Returns & Refunds Extensions (Reusing order_returns & order_refunds)
-- ============================================================================

alter table public.order_returns
  drop constraint if exists order_returns_status_check;

alter table public.order_returns
  add constraint order_returns_status_check check (
    status in (
      'requested',
      'submitted',
      'under_review',
      'approved',
      'rejected',
      'awaiting_return',
      'return_in_transit',
      'received',
      'inspection',
      'refund_processing',
      'refunded',
      'closed'
    )
  );

alter table public.order_returns
  add column if not exists customer_id uuid references public.customers(id) on delete set null,
  add column if not exists customer_notes text,
  add column if not exists return_instructions text,
  add column if not exists return_carrier text,
  add column if not exists return_tracking_number text,
  add column if not exists initiated_by_type text not null default 'admin'
    check (initiated_by_type in ('admin', 'customer')),
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_order_returns_customer on public.order_returns (customer_id, created_at desc);

alter table public.order_return_items
  drop constraint if exists order_return_items_disposition_check;

alter table public.order_return_items
  alter column disposition set default 'pending_inspection';

alter table public.order_return_items
  add constraint order_return_items_disposition_check
  check (disposition in ('pending_inspection', 'restock', 'damaged', 'quarantined'));

create table if not exists public.order_return_events (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references public.order_returns(id) on delete cascade,
  status text not null,
  note text,
  actor_type text not null check (actor_type in ('customer', 'admin', 'system')),
  actor_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_return_events_return on public.order_return_events (return_id, created_at asc);

create table if not exists public.order_return_attachments (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references public.order_returns(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  storage_bucket text not null default 'customer-documents' check (storage_bucket = 'customer-documents'),
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 10485760),
  created_at timestamptz not null default now()
);

create index if not exists idx_order_return_attachments_return on public.order_return_attachments (return_id);

-- ============================================================================
-- PART B: Customer Support Centre Extensions
-- ============================================================================

alter table public.support_tickets
  drop constraint if exists support_tickets_status_check;

alter table public.support_tickets
  add constraint support_tickets_status_check
  check (status in ('open', 'in_progress', 'pending_customer', 'resolved', 'closed'));

alter table public.support_tickets
  add column if not exists category text not null default 'general'
    check (category in (
      'orders_delivery',
      'returns_refunds',
      'bike_components',
      'warranty',
      'technical_support',
      'payments',
      'general'
    )),
  add column if not exists return_id uuid references public.order_returns(id) on delete set null,
  add column if not exists description text;

create index if not exists idx_support_tickets_customer on public.support_tickets (customer_id, updated_at desc);

create table if not exists public.support_ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_type text not null check (sender_type in ('customer', 'staff', 'system')),
  sender_id uuid,
  body text not null,
  is_internal_note boolean not null default false,
  attachment_path text,
  attachment_name text,
  attachment_mime_type text,
  attachment_size_bytes bigint,
  created_at timestamptz not null default now()
);

create index if not exists idx_support_ticket_messages_ticket
  on public.support_ticket_messages (ticket_id, created_at asc);

-- ============================================================================
-- PART C: Customer Documents Extensions
-- ============================================================================

alter table public.order_documents
  alter column order_id drop not null;

alter table public.order_documents
  drop constraint if exists order_documents_doc_type_check;

alter table public.order_documents
  add constraint order_documents_doc_type_check check (
    doc_type in (
      'invoice',
      'receipt',
      'credit_note',
      'refund_confirmation',
      'return_label',
      'warranty_certificate',
      'ownership_record',
      'service_record',
      'other'
    )
  );

alter table public.order_documents
  add column if not exists return_id uuid references public.order_returns(id) on delete set null,
  add column if not exists title text;

-- ============================================================================
-- PART D: Customer Notifications Framework
-- ============================================================================

create table if not exists public.customer_notifications (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  event_type text not null,
  title text not null,
  body text not null,
  action_url text,
  entity_type text,
  entity_id text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_customer_notifications_customer
  on public.customer_notifications (customer_id, is_read, created_at desc);

-- ============================================================================
-- PART E: Row Level Security Policies (Customer & Admin)
-- ============================================================================

-- Returns & Refunds
drop policy if exists "Customer read own order_returns" on public.order_returns;
create policy "Customer read own order_returns" on public.order_returns
  for select using (
    customer_id = public.current_customer_id()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = public.current_customer_id()
    )
  );

drop policy if exists "Customer read own order_return_items" on public.order_return_items;
create policy "Customer read own order_return_items" on public.order_return_items
  for select using (
    exists (
      select 1 from public.order_returns r
      join public.orders o on o.id = r.order_id
      where r.id = return_id
        and (r.customer_id = public.current_customer_id() or o.customer_id = public.current_customer_id())
    )
  );

drop policy if exists "Customer read own order_refunds" on public.order_refunds;
create policy "Customer read own order_refunds" on public.order_refunds
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = public.current_customer_id()
    )
  );

alter table public.order_return_events enable row level security;
alter table public.order_return_attachments enable row level security;

drop policy if exists "Admin read order_return_events" on public.order_return_events;
create policy "Admin read order_return_events" on public.order_return_events
  for select using (public.admin_has_permission('orders:read'));

drop policy if exists "Customer read own order_return_events" on public.order_return_events;
create policy "Customer read own order_return_events" on public.order_return_events
  for select using (
    exists (
      select 1 from public.order_returns r
      join public.orders o on o.id = r.order_id
      where r.id = return_id
        and (r.customer_id = public.current_customer_id() or o.customer_id = public.current_customer_id())
    )
  );

drop policy if exists "Admin read order_return_attachments" on public.order_return_attachments;
create policy "Admin read order_return_attachments" on public.order_return_attachments
  for select using (public.admin_has_permission('orders:read'));

drop policy if exists "Customer read own order_return_attachments" on public.order_return_attachments;
create policy "Customer read own order_return_attachments" on public.order_return_attachments
  for select using (customer_id = public.current_customer_id());

-- Support Tickets & Messages (strict internal note isolation)
drop policy if exists "Customer read own support_tickets" on public.support_tickets;
create policy "Customer read own support_tickets" on public.support_tickets
  for select using (customer_id = public.current_customer_id());

alter table public.support_ticket_messages enable row level security;

drop policy if exists "Admin read support_ticket_messages" on public.support_ticket_messages;
create policy "Admin read support_ticket_messages" on public.support_ticket_messages
  for select using (public.admin_has_permission('leads:read'));

drop policy if exists "Customer read own public support_ticket_messages" on public.support_ticket_messages;
create policy "Customer read own public support_ticket_messages" on public.support_ticket_messages
  for select using (
    is_internal_note = false
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and t.customer_id = public.current_customer_id()
    )
  );

-- Customer Notifications
alter table public.customer_notifications enable row level security;

revoke update on public.customer_notifications from anon, authenticated;
grant update (is_read) on public.customer_notifications to authenticated;

drop policy if exists "Customer read own notifications" on public.customer_notifications;
create policy "Customer read own notifications" on public.customer_notifications
  for select using (customer_id = public.current_customer_id());

drop policy if exists "Customer mark own notifications read" on public.customer_notifications;
create policy "Customer mark own notifications read" on public.customer_notifications
  for update
  using (customer_id = public.current_customer_id())
  with check (customer_id = public.current_customer_id());


-- ============================================================================
-- 0018: Bike Ownership & Lifecycle Management
-- ============================================================================
-- Migration 0018: Bike Ownership & Lifecycle Management
-- Depends on: 202612210001 through 202612210017
-- Do NOT apply directly to production without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Customer Bikes Registry
-- ============================================================================

create table if not exists public.customer_bikes (
  id uuid primary key default gen_random_uuid(),
  ownership_reference text not null unique,
  customer_id uuid not null references public.customers(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  order_item_id uuid references public.order_items(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  manufacturer text not null,
  model text not null,
  model_year integer check (model_year is null or (model_year >= 1970 and model_year <= 2100)),
  bike_category text not null default 'mtb'
    check (bike_category in ('mtb', 'road', 'gravel', 'emtb', 'hybrid', 'bmx', 'kids', 'other')),
  frame_size text,
  colour text,
  frame_serial_number text,
  purchase_date date,
  purchase_source text not null default 'external'
    check (purchase_source in ('peak_bikes', 'external')),
  purchase_location text,
  original_retailer text,
  registration_date timestamptz not null default now(),
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'rejected', 'requires_info')),
  verified_at timestamptz,
  verified_by uuid references auth.users(id) on delete set null,
  verification_notes text,
  warranty_status text not null default 'none'
    check (warranty_status in ('none', 'recorded', 'registered', 'verified', 'manufacturer_confirmed', 'expired', 'claim_open')),
  is_primary boolean not null default false,
  image_url text,
  specs_snapshot jsonb not null default '{}'::jsonb,
  registration_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_bikes_customer
  on public.customer_bikes (customer_id, created_at desc);

create index if not exists idx_customer_bikes_verification
  on public.customer_bikes (verification_status, created_at desc);

create index if not exists idx_customer_bikes_order
  on public.customer_bikes (order_id) where order_id is not null;

-- Prevent duplicate active serial numbers across the registry
create unique index if not exists idx_customer_bikes_unique_serial
  on public.customer_bikes (lower(trim(frame_serial_number)))
  where frame_serial_number is not null
    and trim(frame_serial_number) <> ''
    and verification_status <> 'rejected';

-- ============================================================================
-- PART B: Bike Ownership & Verification Audit History
-- ============================================================================

create table if not exists public.bike_ownership_history (
  id uuid primary key default gen_random_uuid(),
  bike_id uuid not null references public.customer_bikes(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  event_type text not null
    check (event_type in ('registered', 'verification_updated', 'transfer_requested', 'transferred', 'details_updated')),
  previous_status text,
  new_status text,
  note text,
  actor_type text not null check (actor_type in ('customer', 'admin', 'system')),
  actor_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists idx_bike_ownership_history_bike
  on public.bike_ownership_history (bike_id, created_at asc);

-- ============================================================================
-- PART C: Bike Components Register (Preserves Full Replacement History)
-- ============================================================================

create table if not exists public.bike_components (
  id uuid primary key default gen_random_uuid(),
  bike_id uuid not null references public.customer_bikes(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  category text not null
    check (category in ('fork', 'rear_shock', 'brakes', 'drivetrain', 'wheels', 'tyres', 'dropper_post', 'handlebars', 'saddle', 'other')),
  manufacturer text not null,
  model text not null,
  serial_number text,
  origin_type text not null default 'original'
    check (origin_type in ('original', 'upgrade', 'replacement')),
  status text not null default 'active'
    check (status in ('active', 'replaced', 'removed')),
  installed_at date,
  last_serviced_at date,
  replaced_at date,
  replaced_by_component_id uuid references public.bike_components(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bike_components_bike
  on public.bike_components (bike_id, status, created_at desc);

create index if not exists idx_bike_components_customer
  on public.bike_components (customer_id);

-- ============================================================================
-- PART D: Bike Warranty Records
-- ============================================================================

create table if not exists public.bike_warranties (
  id uuid primary key default gen_random_uuid(),
  bike_id uuid not null references public.customer_bikes(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  component_id uuid references public.bike_components(id) on delete set null,
  warranty_scope text not null default 'bike'
    check (warranty_scope in ('bike', 'manufacturer', 'product', 'component')),
  warranty_provider text not null,
  warranty_type text not null,
  warranty_reference text,
  start_date date,
  end_date date,
  coverage_description text,
  proof_document_id uuid references public.order_documents(id) on delete set null,
  status text not null default 'recorded'
    check (status in (
      'recorded',
      'registration_submitted',
      'registration_verified',
      'manufacturer_confirmed',
      'claim_submitted',
      'claim_resolved',
      'expired'
    )),
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bike_warranties_bike
  on public.bike_warranties (bike_id, created_at desc);

create index if not exists idx_bike_warranties_customer
  on public.bike_warranties (customer_id);

-- ============================================================================
-- PART E: Bike Service History
-- ============================================================================

create table if not exists public.bike_service_records (
  id uuid primary key default gen_random_uuid(),
  service_reference text not null unique,
  bike_id uuid not null references public.customer_bikes(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  service_date date not null,
  service_type text not null,
  service_provider text not null,
  work_performed text not null,
  parts_replaced text,
  service_notes text,
  document_id uuid references public.order_documents(id) on delete set null,
  verification_status text not null default 'customer_submitted'
    check (verification_status in (
      'customer_submitted',
      'documentation_provided',
      'admin_verified',
      'approved_provider_verified'
    )),
  recorded_by_type text not null default 'customer'
    check (recorded_by_type in ('customer', 'admin')),
  recorded_by_id uuid,
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bike_service_records_bike
  on public.bike_service_records (bike_id, service_date desc);

create index if not exists idx_bike_service_records_customer
  on public.bike_service_records (customer_id);

-- ============================================================================
-- PART F: Maintenance Recommendations & Per-Bike Maintenance Tasks
-- ============================================================================

create table if not exists public.maintenance_recommendations (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null
    check (category in ('general', 'suspension', 'drivetrain', 'brakes', 'wheels')),
  bike_category text,
  manufacturer text,
  component_category text,
  interval_days integer check (interval_days is null or interval_days > 0),
  interval_hours integer check (interval_hours is null or interval_hours > 0),
  guidance_source text not null default 'general_recommendation'
    check (guidance_source in ('manufacturer_guidance', 'general_recommendation')),
  instructions text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_maintenance_recommendations_active
  on public.maintenance_recommendations (is_active, category);

create table if not exists public.bike_maintenance_tasks (
  id uuid primary key default gen_random_uuid(),
  bike_id uuid not null references public.customer_bikes(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  recommendation_id uuid references public.maintenance_recommendations(id) on delete set null,
  component_id uuid references public.bike_components(id) on delete set null,
  title text not null,
  category text not null
    check (category in ('general', 'suspension', 'drivetrain', 'brakes', 'wheels')),
  guidance_source text not null default 'general_recommendation'
    check (guidance_source in ('manufacturer_guidance', 'general_recommendation')),
  interval_days integer check (interval_days is null or interval_days > 0),
  last_completed_at date,
  next_due_at date,
  status text not null default 'upcoming'
    check (status in ('upcoming', 'due_soon', 'overdue', 'completed')),
  completion_notes text,
  document_id uuid references public.order_documents(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bike_maintenance_tasks_bike
  on public.bike_maintenance_tasks (bike_id, next_due_at asc);

create index if not exists idx_bike_maintenance_tasks_customer
  on public.bike_maintenance_tasks (customer_id, status);

-- ============================================================================
-- PART G: Extend Existing Document & Support Infrastructure (No Duplication)
-- ============================================================================

alter table public.order_documents
  drop constraint if exists order_documents_doc_type_check;

alter table public.order_documents
  add constraint order_documents_doc_type_check check (
    doc_type in (
      'invoice',
      'receipt',
      'credit_note',
      'refund_confirmation',
      'return_label',
      'warranty_certificate',
      'ownership_record',
      'service_record',
      'proof_of_purchase',
      'warranty_registration',
      'bike_photo',
      'maintenance_receipt',
      'other'
    )
  );

alter table public.order_documents
  add column if not exists bike_id uuid references public.customer_bikes(id) on delete set null,
  add column if not exists warranty_id uuid references public.bike_warranties(id) on delete set null,
  add column if not exists service_record_id uuid references public.bike_service_records(id) on delete set null,
  add column if not exists component_id uuid references public.bike_components(id) on delete set null;

create index if not exists idx_order_documents_bike
  on public.order_documents (bike_id) where bike_id is not null;

alter table public.support_tickets
  add column if not exists bike_id uuid references public.customer_bikes(id) on delete set null;

-- ============================================================================
-- PART H: Row Level Security Policies (Strict Customer & Admin Isolation)
-- ============================================================================

alter table public.customer_bikes enable row level security;
alter table public.bike_ownership_history enable row level security;
alter table public.bike_components enable row level security;
alter table public.bike_warranties enable row level security;
alter table public.bike_service_records enable row level security;
alter table public.maintenance_recommendations enable row level security;
alter table public.bike_maintenance_tasks enable row level security;

-- customer_bikes
drop policy if exists "Admin read customer_bikes" on public.customer_bikes;
create policy "Admin read customer_bikes" on public.customer_bikes
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own customer_bikes" on public.customer_bikes;
create policy "Customer read own customer_bikes" on public.customer_bikes
  for select using (customer_id = public.current_customer_id());

-- bike_ownership_history
drop policy if exists "Admin read bike_ownership_history" on public.bike_ownership_history;
create policy "Admin read bike_ownership_history" on public.bike_ownership_history
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own bike_ownership_history" on public.bike_ownership_history;
create policy "Customer read own bike_ownership_history" on public.bike_ownership_history
  for select using (
    exists (
      select 1 from public.customer_bikes b
      where b.id = bike_id and b.customer_id = public.current_customer_id()
    )
  );

-- bike_components
drop policy if exists "Admin read bike_components" on public.bike_components;
create policy "Admin read bike_components" on public.bike_components
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own bike_components" on public.bike_components;
create policy "Customer read own bike_components" on public.bike_components
  for select using (customer_id = public.current_customer_id());

-- bike_warranties
drop policy if exists "Admin read bike_warranties" on public.bike_warranties;
create policy "Admin read bike_warranties" on public.bike_warranties
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own bike_warranties" on public.bike_warranties;
create policy "Customer read own bike_warranties" on public.bike_warranties
  for select using (customer_id = public.current_customer_id());

-- bike_service_records
drop policy if exists "Admin read bike_service_records" on public.bike_service_records;
create policy "Admin read bike_service_records" on public.bike_service_records
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own bike_service_records" on public.bike_service_records;
create policy "Customer read own bike_service_records" on public.bike_service_records
  for select using (customer_id = public.current_customer_id());

-- maintenance_recommendations (read-only catalogue of general/admin recommendations)
drop policy if exists "Read active maintenance_recommendations" on public.maintenance_recommendations;
create policy "Read active maintenance_recommendations" on public.maintenance_recommendations
  for select using (is_active = true or public.admin_has_permission('products:read'));

-- bike_maintenance_tasks
drop policy if exists "Admin read bike_maintenance_tasks" on public.bike_maintenance_tasks;
create policy "Admin read bike_maintenance_tasks" on public.bike_maintenance_tasks
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own bike_maintenance_tasks" on public.bike_maintenance_tasks;
create policy "Customer read own bike_maintenance_tasks" on public.bike_maintenance_tasks
  for select using (customer_id = public.current_customer_id());

-- Seed baseline general maintenance recommendations (explicitly marked general_recommendation)
insert into public.maintenance_recommendations (title, category, interval_days, guidance_source, instructions)
select v.title, v.category, v.interval_days, 'general_recommendation', v.instructions
from (
  values
    ('General Bike & Bolt Torque Inspection', 'general', 90, 'General recommendation: check stem, bar, axle, and suspension pivot bolts to manufacturer torque specs.'),
    ('Fork Lower-Leg Service Check', 'suspension', 180, 'General recommendation: inspect stanchions and seals; consult fork manufacturer service schedule for exact hour intervals.'),
    ('Chain Wear & Drivetrain Check', 'drivetrain', 60, 'General recommendation: measure chain elongation with a wear gauge and inspect cassette/chainring teeth.'),
    ('Brake Pad & Rotor Inspection', 'brakes', 60, 'General recommendation: check pad compound thickness and rotor straightness before wet or alpine rides.'),
    ('Tubeless Sealant Top-Up & Tyre Check', 'wheels', 90, 'General recommendation: refresh tubeless sealant and inspect sidewalls for cuts or dry rot.')
) as v(title, category, interval_days, instructions)
where not exists (select 1 from public.maintenance_recommendations);


-- ============================================================================
-- 0019: Peak Club Plus Subscription Infrastructure, Billing & Entitlements
-- ============================================================================
-- Migration 0019: Peak Club Plus Subscription Infrastructure, Billing & Entitlements
-- Depends on: 202612210001 through 202612210018
-- Do NOT apply directly to production without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Customer Stripe Account Mapping (Reuse public.customers)
-- ============================================================================

alter table public.customers
  add column if not exists stripe_customer_id text;

create unique index if not exists idx_customers_stripe_customer_id
  on public.customers (stripe_customer_id)
  where stripe_customer_id is not null;

-- ============================================================================
-- PART B: Membership Plans (Configurable Pricing — No Hardcoded Live IDs)
-- ============================================================================

create table if not exists public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tier text not null default 'plus' check (tier in ('free', 'plus')),
  billing_interval text not null check (billing_interval in ('month', 'year')),
  price_gbp numeric(10,2) not null check (price_gbp >= 0),
  vat_rate numeric(5,4) not null default 0.2000 check (vat_rate >= 0 and vat_rate <= 1),
  currency text not null default 'gbp',
  stripe_product_id text,
  stripe_price_id text,
  is_active boolean not null default true,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.membership_plans (slug, name, tier, billing_interval, price_gbp, vat_rate, currency, is_active, is_public)
values
  ('peak_club_plus_monthly', 'Peak Club Plus — Monthly', 'plus', 'month', 7.99, 0.2000, 'gbp', true, false),
  ('peak_club_plus_annual', 'Peak Club Plus — Annual', 'plus', 'year', 79.00, 0.2000, 'gbp', true, false)
on conflict (slug) do nothing;

-- ============================================================================
-- PART C: Customer Subscriptions (One Active Paid Subscription Per Customer)
-- ============================================================================

create table if not exists public.customer_subscriptions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  plan_id uuid not null references public.membership_plans(id),
  stripe_customer_id text,
  stripe_subscription_id text unique,
  stripe_checkout_session_id text unique,
  idempotency_key text unique,
  status text not null
    check (status in ('incomplete', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'expired')),
  billing_interval text not null check (billing_interval in ('month', 'year')),
  gross_amount_gbp numeric(10,2) not null,
  vat_amount_gbp numeric(10,2) not null default 0,
  net_amount_gbp numeric(10,2) not null default 0,
  currency text not null default 'gbp',
  current_period_start timestamptz,
  current_period_end timestamptz,
  grace_period_ends_at timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  ended_at timestamptz,
  cooling_off_ends_at timestamptz,
  pre_contract_accepted_at timestamptz,
  last_stripe_event_created_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_subscriptions_customer
  on public.customer_subscriptions (customer_id, created_at desc);

create index if not exists idx_customer_subscriptions_status
  on public.customer_subscriptions (status, current_period_end);

-- Enforce at most one active/pending-recovery subscription per customer
create unique index if not exists idx_customer_subscriptions_one_active
  on public.customer_subscriptions (customer_id)
  where status in ('trialing', 'active', 'past_due');

-- ============================================================================
-- PART D: Subscription Lifecycle Events (Immutable History & Webhook Idempotency)
-- ============================================================================

create table if not exists public.subscription_events (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.customer_subscriptions(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  stripe_event_id text unique,
  event_type text not null,
  previous_status text,
  new_status text,
  amount_gbp numeric(10,2),
  actor_type text not null default 'system'
    check (actor_type in ('customer', 'admin', 'stripe', 'system')),
  actor_id uuid,
  payload_summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_subscription_events_customer
  on public.subscription_events (customer_id, created_at desc);

create index if not exists idx_subscription_events_subscription
  on public.subscription_events (subscription_id, created_at asc);

-- ============================================================================
-- PART E: Central Entitlement Definitions (Explicit Activation State)
-- ============================================================================

create table if not exists public.membership_entitlements (
  key text primary key,
  name text not null,
  description text,
  requires_plus boolean not null default true,
  is_feature_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.membership_entitlements (key, name, description, requires_plus, is_feature_enabled)
values
  ('peak_club_plus', 'Peak Club Plus Core Membership', 'Core paid Peak Club Plus subscription status.', true, true),
  ('ai_pit_crew', 'AI Pit Crew', 'Bike-specific AI mechanical troubleshooting & compatibility assistant.', true, false),
  ('member_pricing', 'Member Pricing', 'Exclusive Peak Club Plus discounts on eligible parts and consumables.', true, false),
  ('priority_support', 'Priority Support', 'Priority triage SLA on Peak Bikes customer support tickets.', true, false),
  ('reduced_free_shipping_threshold', 'Express Member Shipping', 'Reduced free UK shipping threshold for Peak Club Plus members.', true, false),
  ('partner_service_benefits', 'Partner Workshop Benefits', 'Preferential servicing rates with approved partner workshops.', true, false)
on conflict (key) do nothing;

-- ============================================================================
-- PART F: Row Level Security (Strict Customer & Admin Isolation)
-- ============================================================================

alter table public.membership_plans enable row level security;
alter table public.customer_subscriptions enable row level security;
alter table public.subscription_events enable row level security;
alter table public.membership_entitlements enable row level security;

drop policy if exists "Read active membership_plans" on public.membership_plans;
create policy "Read active membership_plans" on public.membership_plans
  for select using (is_active = true or public.admin_has_permission('settings:read'));

drop policy if exists "Read membership_entitlements" on public.membership_entitlements;
create policy "Read membership_entitlements" on public.membership_entitlements
  for select using (true);

drop policy if exists "Admin read customer_subscriptions" on public.customer_subscriptions;
create policy "Admin read customer_subscriptions" on public.customer_subscriptions
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own customer_subscriptions" on public.customer_subscriptions;
create policy "Customer read own customer_subscriptions" on public.customer_subscriptions
  for select using (customer_id = public.current_customer_id());

drop policy if exists "Admin read subscription_events" on public.subscription_events;
create policy "Admin read subscription_events" on public.subscription_events
  for select using (public.admin_has_permission('customers:read'));

drop policy if exists "Customer read own subscription_events" on public.subscription_events;
create policy "Customer read own subscription_events" on public.subscription_events
  for select using (customer_id = public.current_customer_id());


-- ============================================================================
-- 0020: Stripe Embedded Checkout & Terminal S710 POS Support
-- ============================================================================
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


-- ============================================================================
-- 0021: Peak Club Plus Commercial Benefits
-- ============================================================================
-- Migration 0021: Peak Club Plus Commercial Benefits (Member Pricing, Enhanced Delivery, Priority Support)
-- Depends on: 202612210001 through 202612210020
-- Do NOT apply directly to production without reviewing supabase/migrations/README.md.

-- ============================================================================
-- PART A: Extend Central Entitlements with Independently Controllable Keys
-- ============================================================================

insert into public.membership_entitlements (key, name, description, requires_plus, is_feature_enabled)
values
  ('member_product_pricing', 'Member Product Pricing', 'Preferential member pricing on eligible products with margin protection.', true, false),
  ('enhanced_delivery', 'Enhanced Delivery', 'Reduced free-delivery threshold on eligible Peak Club Plus orders.', true, false),
  ('priority_support', 'Priority Support', 'Priority support routing and internal response targets for Peak Club Plus.', true, false)
on conflict (key) do nothing;

-- ============================================================================
-- PART B: Configurable Member Pricing Rules (With Margin Floor)
-- ============================================================================

create table if not exists public.member_pricing_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  scope text not null default 'all' check (scope in ('all', 'product', 'category', 'brand')),
  target_ids uuid[] not null default '{}',
  excluded_product_ids uuid[] not null default '{}',
  excluded_category_ids uuid[] not null default '{}',
  excluded_brand_ids uuid[] not null default '{}',
  discount_type text not null default 'percentage' check (discount_type in ('percentage', 'fixed_gbp')),
  discount_value numeric(10,2) not null default 5.00 check (discount_value >= 0),
  max_discount_gbp numeric(10,2) check (max_discount_gbp is null or max_discount_gbp >= 0),
  min_margin_pct numeric(5,2) not null default 15.00 check (min_margin_pct >= 0 and min_margin_pct <= 100),
  allow_missing_cost boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.member_pricing_rules (
  name, scope, discount_type, discount_value, max_discount_gbp, min_margin_pct, allow_missing_cost, is_active
)
select
  'Default Peak Club Plus 5% Member Pricing (Inactive Draft)',
  'all',
  'percentage',
  5.00,
  50.00,
  15.00,
  false,
  false
where not exists (select 1 from public.member_pricing_rules);

-- ============================================================================
-- PART C: Configurable Member Delivery Policies
-- ============================================================================

create table if not exists public.member_delivery_policies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  standard_free_threshold_gbp numeric(10,2) not null default 50.00 check (standard_free_threshold_gbp >= 0),
  plus_free_threshold_gbp numeric(10,2) not null default 25.00 check (plus_free_threshold_gbp >= 0),
  base_shipping_gbp numeric(10,2) not null default 4.99 check (base_shipping_gbp >= 0),
  max_subsidy_gbp numeric(10,2) check (max_subsidy_gbp is null or max_subsidy_gbp >= 0),
  eligible_shipping_methods text[] not null default array['standard'],
  excluded_shipping_classes text[] not null default array['oversized', 'bike_freight', 'specialist'],
  excluded_product_ids uuid[] not null default '{}',
  excluded_category_ids uuid[] not null default '{}',
  excluded_postcodes text[] not null default '{}',
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.member_delivery_policies (
  name, standard_free_threshold_gbp, plus_free_threshold_gbp, base_shipping_gbp, max_subsidy_gbp, is_active
)
select
  'Default Peak Club Plus Delivery Policy (Inactive Draft)',
  50.00,
  25.00,
  4.99,
  4.99,
  false
where not exists (select 1 from public.member_delivery_policies);

-- ============================================================================
-- PART D: Priority Customer Support Extensions & SLA Config
-- ============================================================================

alter table public.support_tickets
  add column if not exists membership_tier text not null default 'free' check (membership_tier in ('free', 'plus')),
  add column if not exists is_priority_club boolean not null default false,
  add column if not exists first_responded_at timestamptz,
  add column if not exists resolved_at timestamptz,
  add column if not exists sla_target_hours integer,
  add column if not exists sla_met boolean;

create index if not exists idx_support_tickets_priority_club
  on public.support_tickets (is_priority_club, status, created_at desc);

create table if not exists public.support_sla_config (
  id uuid primary key default gen_random_uuid(),
  membership_tier text not null unique check (membership_tier in ('free', 'plus')),
  first_response_target_hours integer not null check (first_response_target_hours > 0),
  resolution_target_hours integer not null check (resolution_target_hours > 0),
  is_active boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.support_sla_config (membership_tier, first_response_target_hours, resolution_target_hours, is_active)
values
  ('free', 48, 120, false),
  ('plus', 12, 48, false)
on conflict (membership_tier) do nothing;

-- ============================================================================
-- PART E: Benefit Usage Ledger (Reporting & Audit)
-- ============================================================================

create table if not exists public.member_benefit_usages (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  subscription_id uuid references public.customer_subscriptions(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  ticket_id uuid references public.support_tickets(id) on delete set null,
  benefit_key text not null check (benefit_key in ('member_product_pricing', 'enhanced_delivery', 'priority_support')),
  discount_gbp numeric(10,2) not null default 0,
  shipping_subsidy_gbp numeric(10,2) not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_member_benefit_usages_customer
  on public.member_benefit_usages (customer_id, created_at desc);

create index if not exists idx_member_benefit_usages_benefit
  on public.member_benefit_usages (benefit_key, created_at desc);

-- ============================================================================
-- PART F: Row Level Security Policies
-- ============================================================================

alter table public.member_pricing_rules enable row level security;
alter table public.member_delivery_policies enable row level security;
alter table public.support_sla_config enable row level security;
alter table public.member_benefit_usages enable row level security;

drop policy if exists "Admin read member_pricing_rules" on public.member_pricing_rules;
create policy "Admin read member_pricing_rules" on public.member_pricing_rules
  for select using (public.admin_has_permission('marketing:read') or public.admin_has_permission('settings:read'));

drop policy if exists "Admin read member_delivery_policies" on public.member_delivery_policies;
create policy "Admin read member_delivery_policies" on public.member_delivery_policies
  for select using (public.admin_has_permission('settings:read'));

drop policy if exists "Admin read support_sla_config" on public.support_sla_config;
create policy "Admin read support_sla_config" on public.support_sla_config
  for select using (public.admin_has_permission('leads:read') or public.admin_has_permission('settings:read'));

drop policy if exists "Admin read member_benefit_usages" on public.member_benefit_usages;
create policy "Admin read member_benefit_usages" on public.member_benefit_usages
  for select using (public.admin_has_permission('customers:read') or public.admin_has_permission('analytics:read'));

drop policy if exists "Customer read own member_benefit_usages" on public.member_benefit_usages;
create policy "Customer read own member_benefit_usages" on public.member_benefit_usages
  for select using (customer_id = public.current_customer_id());
