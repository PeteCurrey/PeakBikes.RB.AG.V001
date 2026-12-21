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
