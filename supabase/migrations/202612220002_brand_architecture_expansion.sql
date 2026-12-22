-- Migration 202612220002: Brand Authority & SEO Architecture Expansion (CD016B)
-- Depends on: supabase/schema.sql, 202612210001_admin_rbac_mfa_audit.sql,
--             202612210003_catalogue_merchandising.sql, 202612210008_cms_seo_redirects.sql,
--             202612210014_final_security_qa_cleanup.sql
--
-- IMPORTANT: DO NOT APPLY TO PRODUCTION WITHOUT EXPLICIT OWNER APPROVAL.
-- Non-destructive, additive-only migration. Preserves all existing columns, FKs,
-- existing RLS policies, and existing admin permissions.

-- ============================================================================
-- 1. Extend public.brands (Additive-only; reuses existing id, slug, name,
--    description, logo_url, website_url, sort_order, is_active, created_at, updated_at)
-- ============================================================================
alter table public.brands
  add column if not exists brand_kind text not null default 'manufacturer'
    check (brand_kind in ('manufacturer', 'house', 'flagship')),
  add column if not exists tagline text,
  add column if not exists hero_image_url text,
  add column if not exists hero_alt text,
  add column if not exists brand_palette jsonb not null default '{}'::jsonb,
  add column if not exists visual_theme text not null default 'light'
    check (visual_theme in ('light', 'dark', 'editorial')),
  add column if not exists priority_tier text not null default 'P3'
    check (priority_tier in ('P1', 'P2', 'P3')),
  add column if not exists disciplines text[] not null default '{}',
  add column if not exists editorial_content jsonb not null default '{}'::jsonb,
  add column if not exists faqs jsonb not null default '[]'::jsonb,
  add column if not exists publication_status text not null default 'draft'
    check (publication_status in ('draft', 'published', 'archived')),
  add column if not exists is_indexed boolean not null default false;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_brands_index_requires_published'
      and conrelid = 'public.brands'::regclass
  ) then
    alter table public.brands
      add constraint chk_brands_index_requires_published
      check (not is_indexed or publication_status = 'published');
  end if;
end $$;

-- Indexes for storefront brand queries, priority filtering, and sitemap generation
create index if not exists idx_brands_pub_index
  on public.brands (publication_status, is_indexed, sort_order)
  where is_active = true;

create index if not exists idx_brands_priority_tier
  on public.brands (priority_tier, brand_kind)
  where is_active = true;

-- ============================================================================
-- 2. Relational Featured Products per Brand
-- ============================================================================
create table if not exists public.brand_featured_products (
  brand_id uuid not null references public.brands(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  sort_order int not null default 0,
  merchandising_note text,
  created_at timestamptz not null default now(),
  primary key (brand_id, product_id)
);

create index if not exists idx_brand_featured_products_sort
  on public.brand_featured_products (brand_id, sort_order);

create index if not exists idx_brand_featured_products_product_id
  on public.brand_featured_products (product_id);

-- ============================================================================
-- 3. Relational Related Manufacturers per Brand
-- ============================================================================
create table if not exists public.brand_relations (
  brand_id uuid not null references public.brands(id) on delete cascade,
  related_brand_id uuid not null references public.brands(id) on delete cascade,
  relation_type text not null default 'related'
    check (relation_type in ('related', 'compatible', 'ecosystem_partner', 'alternative')),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  primary key (brand_id, related_brand_id, relation_type),
  constraint chk_brand_relations_no_self check (brand_id <> related_brand_id)
);

create index if not exists idx_brand_relations_sort
  on public.brand_relations (brand_id, sort_order);

create index if not exists idx_brand_relations_related_brand_id
  on public.brand_relations (related_brand_id);

-- ============================================================================
-- 4. Link public.collections to public.brands via brand_id
-- ============================================================================
alter table public.collections
  add column if not exists brand_id uuid references public.brands(id) on delete set null;

create index if not exists idx_collections_brand_id
  on public.collections (brand_id)
  where brand_id is not null;

-- ============================================================================
-- 5. Grants & Row Level Security for New Relational Tables
--    Preserves existing public.brands, public.collections, and public.seo_metadata
--    policies unchanged. Scopes admin policies TO authenticated so anon never
--    invokes public.admin_has_permission() (revoked from anon in 0014).
-- ============================================================================
grant select on public.brand_featured_products to anon, authenticated;
grant insert, update, delete on public.brand_featured_products to authenticated;
grant all on public.brand_featured_products to service_role;

grant select on public.brand_relations to anon, authenticated;
grant insert, update, delete on public.brand_relations to authenticated;
grant all on public.brand_relations to service_role;

alter table public.brand_featured_products enable row level security;
alter table public.brand_relations enable row level security;

drop policy if exists "Public read brand_featured_products" on public.brand_featured_products;
drop policy if exists "Public read published brand_featured_products" on public.brand_featured_products;
create policy "Public read published brand_featured_products" on public.brand_featured_products
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.brands b
      where b.id = brand_featured_products.brand_id
        and b.is_active = true
        and b.publication_status = 'published'
    )
    and exists (
      select 1 from public.products p
      where p.id = brand_featured_products.product_id
        and p.status = 'published'
    )
  );

drop policy if exists "Admin read brand_featured_products" on public.brand_featured_products;
create policy "Admin read brand_featured_products" on public.brand_featured_products
  for select
  to authenticated
  using (public.admin_has_permission('products:read'));

drop policy if exists "Admin manage brand_featured_products" on public.brand_featured_products;
create policy "Admin manage brand_featured_products" on public.brand_featured_products
  for all
  to authenticated
  using (
    public.admin_has_permission('categories:write')
    or public.admin_has_permission('merchandising:manage')
  )
  with check (
    public.admin_has_permission('categories:write')
    or public.admin_has_permission('merchandising:manage')
  );

drop policy if exists "Public read brand_relations" on public.brand_relations;
drop policy if exists "Public read published brand_relations" on public.brand_relations;
create policy "Public read published brand_relations" on public.brand_relations
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.brands b
      where b.id = brand_relations.brand_id
        and b.is_active = true
        and b.publication_status = 'published'
    )
    and exists (
      select 1 from public.brands rb
      where rb.id = brand_relations.related_brand_id
        and rb.is_active = true
        and rb.publication_status = 'published'
    )
  );

drop policy if exists "Admin read brand_relations" on public.brand_relations;
create policy "Admin read brand_relations" on public.brand_relations
  for select
  to authenticated
  using (public.admin_has_permission('products:read'));

drop policy if exists "Admin manage brand_relations" on public.brand_relations;
create policy "Admin manage brand_relations" on public.brand_relations
  for all
  to authenticated
  using (
    public.admin_has_permission('categories:write')
    or public.admin_has_permission('merchandising:manage')
  )
  with check (
    public.admin_has_permission('categories:write')
    or public.admin_has_permission('merchandising:manage')
  );

-- ============================================================================
-- ROLLBACK STRATEGY (Reference Only — Run only if reverting this migration)
-- ============================================================================
-- drop policy if exists "Admin manage brand_relations" on public.brand_relations;
-- drop policy if exists "Admin read brand_relations" on public.brand_relations;
-- drop policy if exists "Public read published brand_relations" on public.brand_relations;
-- drop policy if exists "Admin manage brand_featured_products" on public.brand_featured_products;
-- drop policy if exists "Admin read brand_featured_products" on public.brand_featured_products;
-- drop policy if exists "Public read published brand_featured_products" on public.brand_featured_products;
-- drop table if exists public.brand_relations;
-- drop table if exists public.brand_featured_products;
-- drop index if exists public.idx_collections_brand_id;
-- alter table public.collections drop column if exists brand_id;
-- drop index if exists public.idx_brands_priority_tier;
-- drop index if exists public.idx_brands_pub_index;
-- alter table public.brands drop constraint if exists chk_brands_index_requires_published;
-- alter table public.brands
--   drop column if exists is_indexed,
--   drop column if exists publication_status,
--   drop column if exists faqs,
--   drop column if exists editorial_content,
--   drop column if exists disciplines,
--   drop column if exists priority_tier,
--   drop column if exists visual_theme,
--   drop column if exists brand_palette,
--   drop column if exists hero_alt,
--   drop column if exists hero_image_url,
--   drop column if exists tagline,
--   drop column if exists brand_kind;
