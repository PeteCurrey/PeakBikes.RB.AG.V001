-- Migration 202612220020b: Media, Merchandising & Brand Relationships (Directive 020B-R2)
-- Depends on: supabase/schema.sql, 202612210003_catalogue_merchandising.sql,
--             202612210008_cms_seo_redirects.sql, 202612210009_crm_protection_cms_seo_marketing.sql,
--             202612210014_final_security_qa_cleanup.sql, 20261221203000_merchandising_studio.sql,
--             202612220002_brand_architecture_expansion.sql
--
-- IMPORTANT: DO NOT APPLY TO PRODUCTION WITHOUT EXPLICIT OWNER APPROVAL.
-- Idempotent, additive-only, non-destructive migration.
-- Zero placeholder imagery. Zero automatic publication of ALKOTA or homepage content.

-- ============================================================================
-- 0. Explicit Preconditions & Existing Constraint Verification
-- ============================================================================
do $$
begin
  if to_regclass('public.storefront_media_assets') is null then
    raise exception 'Precondition failed: public.storefront_media_assets does not exist.';
  end if;
  if to_regclass('public.cms_pages') is null then
    raise exception 'Precondition failed: public.cms_pages does not exist.';
  end if;
  if to_regclass('public.storefront_collections') is null or to_regclass('public.storefront_collection_products') is null then
    raise exception 'Precondition failed: storefront_collections / storefront_collection_products missing.';
  end if;
  if to_regclass('public.navigation_menus') is null then
    raise exception 'Precondition failed: public.navigation_menus does not exist.';
  end if;

  -- Verify ON CONFLICT (location) is backed by a valid, non-partial unique index on exactly (location)
  if not exists (
    select 1
    from pg_index i
    join pg_class idx on idx.oid = i.indexrelid
    join pg_class tbl on tbl.oid = i.indrelid
    join pg_namespace ns on ns.oid = tbl.relnamespace
    join pg_attribute a on a.attrelid = tbl.oid and a.attnum = i.indkey[0]
    where ns.nspname = 'public'
      and tbl.relname = 'navigation_menus'
      and i.indisunique = true
      and i.indisvalid = true
      and i.indisready = true
      and i.indpred is null
      and i.indnkeyatts = 1
      and i.indnatts = 1
      and a.attname = 'location'
  ) then
    raise exception 'Precondition failed: navigation_menus lacks a valid, non-partial unique index on exactly (location).';
  end if;

  -- Verify ON CONFLICT (collection_id, product_slug) is backed by a valid, non-partial composite unique index on (collection_id, product_slug) in that order
  if not exists (
    select 1
    from pg_index i
    join pg_class idx on idx.oid = i.indexrelid
    join pg_class tbl on tbl.oid = i.indrelid
    join pg_namespace ns on ns.oid = tbl.relnamespace
    join pg_attribute a1 on a1.attrelid = tbl.oid and a1.attnum = i.indkey[0]
    join pg_attribute a2 on a2.attrelid = tbl.oid and a2.attnum = i.indkey[1]
    where ns.nspname = 'public'
      and tbl.relname = 'storefront_collection_products'
      and i.indisunique = true
      and i.indisvalid = true
      and i.indisready = true
      and i.indpred is null
      and i.indnkeyatts = 2
      and i.indnatts = 2
      and a1.attname = 'collection_id'
      and a2.attname = 'product_slug'
  ) then
    raise exception 'Precondition failed: storefront_collection_products lacks a valid, non-partial composite unique index on (collection_id, product_slug).';
  end if;
end $$;

-- ============================================================================
-- 1. Extend public.storefront_media_assets with category and tags
-- ============================================================================
alter table public.storefront_media_assets
  add column if not exists category text not null default 'general',
  add column if not exists tags text[] not null default '{}';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_storefront_media_assets_category'
      and conrelid = 'public.storefront_media_assets'::regclass
  ) then
    alter table public.storefront_media_assets
      add constraint chk_storefront_media_assets_category
      check (category in ('general', 'product', 'brand', 'category', 'banner', 'editorial', 'document'));
  end if;
end $$;

create index if not exists idx_storefront_media_category
  on public.storefront_media_assets (category, created_at desc);

-- ============================================================================
-- 2. Nullable Media Asset Foreign Keys on Catalogue, Brands, Categories & CMS
--    (ON DELETE SET NULL; existing URL columns preserved for backward compatibility)
-- ============================================================================
alter table public.product_media
  add column if not exists media_asset_id uuid references public.storefront_media_assets(id) on delete set null;

create index if not exists idx_product_media_asset_id
  on public.product_media (media_asset_id)
  where media_asset_id is not null;

alter table public.brands
  add column if not exists logo_asset_id uuid references public.storefront_media_assets(id) on delete set null,
  add column if not exists hero_asset_id uuid references public.storefront_media_assets(id) on delete set null;

create index if not exists idx_brands_logo_asset_id
  on public.brands (logo_asset_id)
  where logo_asset_id is not null;

create index if not exists idx_brands_hero_asset_id
  on public.brands (hero_asset_id)
  where hero_asset_id is not null;

alter table public.categories
  add column if not exists image_asset_id uuid references public.storefront_media_assets(id) on delete set null,
  add column if not exists display_order int not null default 0,
  add column if not exists is_featured boolean not null default false;

create index if not exists idx_categories_featured_order
  on public.categories (is_featured, display_order, sort_order)
  where is_active = true;

-- CMS Pages: top-level nullable FKs for desktop hero, mobile hero, banner, editorial
alter table public.cms_pages
  add column if not exists hero_asset_id uuid references public.storefront_media_assets(id) on delete set null,
  add column if not exists mobile_hero_asset_id uuid references public.storefront_media_assets(id) on delete set null,
  add column if not exists banner_asset_id uuid references public.storefront_media_assets(id) on delete set null,
  add column if not exists editorial_asset_id uuid references public.storefront_media_assets(id) on delete set null;

create index if not exists idx_cms_pages_hero_asset_id
  on public.cms_pages (hero_asset_id) where hero_asset_id is not null;
create index if not exists idx_cms_pages_mobile_hero_asset_id
  on public.cms_pages (mobile_hero_asset_id) where mobile_hero_asset_id is not null;
create index if not exists idx_cms_pages_banner_asset_id
  on public.cms_pages (banner_asset_id) where banner_asset_id is not null;
create index if not exists idx_cms_pages_editorial_asset_id
  on public.cms_pages (editorial_asset_id) where editorial_asset_id is not null;

-- CMS Page Section / Repeatable Media Relationships
-- Deleting cms_pages cascades to cms_page_media; deleting media asset nulls media_asset_id.
create table if not exists public.cms_page_media (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.cms_pages(id) on delete cascade,
  media_asset_id uuid references public.storefront_media_assets(id) on delete set null,
  block_id text,
  media_role text not null default 'section'
    check (media_role in ('desktop_hero', 'mobile_hero', 'section', 'banner', 'editorial')),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cms_page_media_page
  on public.cms_page_media (page_id, sort_order);
create index if not exists idx_cms_page_media_asset
  on public.cms_page_media (media_asset_id) where media_asset_id is not null;

alter table public.cms_page_media enable row level security;

grant select on public.cms_page_media to anon, authenticated;
grant insert, update, delete on public.cms_page_media to authenticated;
grant all on public.cms_page_media to service_role;

-- Separate anon/public policy (never invokes admin_has_permission, which is revoked from anon)
drop policy if exists "Public read published cms_page_media" on public.cms_page_media;
create policy "Public read published cms_page_media" on public.cms_page_media
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.cms_pages p
      where p.id = page_id
        and p.status = 'published'
    )
  );

drop policy if exists "Admin read all cms_page_media" on public.cms_page_media;
create policy "Admin read all cms_page_media" on public.cms_page_media
  for select to authenticated
  using (public.admin_has_permission('cms:read'));

drop policy if exists "Admin manage cms_page_media" on public.cms_page_media;
create policy "Admin manage cms_page_media" on public.cms_page_media
  for all to authenticated
  using (public.admin_has_permission('cms:write'))
  with check (public.admin_has_permission('cms:write'));

-- ============================================================================
-- 3. Authoritative Collection Product Integrity (storefront_collection_products)
-- ============================================================================
alter table public.storefront_collection_products
  add column if not exists product_id uuid references public.products(id) on delete cascade;

create index if not exists idx_storefront_collection_products_product_id
  on public.storefront_collection_products (product_id)
  where product_id is not null;

-- Safe backfill only where product_slug resolves to an existing products.id
update public.storefront_collection_products scp
set product_id = p.id
from public.products p
where scp.product_id is null
  and scp.product_slug = p.slug;

-- Diagnostic & duplicate guard before creating unique index (never silently deletes)
do $$
declare
  v_dup_count int := 0;
  v_unmatched_count int := 0;
begin
  select count(*) into v_dup_count
  from (
    select collection_id, product_id
    from public.storefront_collection_products
    where product_id is not null
    group by collection_id, product_id
    having count(*) > 1
  ) dups;

  if v_dup_count > 0 then
    raise exception 'Duplicate (collection_id, product_id) memberships detected (% group(s)). Run diagnostic query in PEAK_DIRECTIVE_020B_R2_SCHEMA_VALIDATION.sql to resolve manually before creating unique index.', v_dup_count;
  end if;

  select count(*) into v_unmatched_count
  from public.storefront_collection_products
  where product_id is null;

  if v_unmatched_count > 0 then
    raise notice 'Notice: % storefront_collection_products row(s) have unmatched product_slug (product_id remains NULL).', v_unmatched_count;
  end if;
end $$;

create unique index if not exists idx_storefront_collection_products_unique_pid
  on public.storefront_collection_products (collection_id, product_id)
  where product_id is not null;

-- Hardened collection synchronisation trigger (handles all INSERT & UPDATE cases)
create or replace function public.sync_storefront_collection_product_ref()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_slug text;
  v_id uuid;
  v_new_slug text;
  v_old_slug text;
  v_id_changed boolean;
  v_slug_changed boolean;
begin
  v_new_slug := nullif(btrim(new.product_slug), '');

  if tg_op = 'INSERT' then
    if new.product_id is not null and v_new_slug is not null then
      select p.slug into v_slug from public.products p where p.id = new.product_id;
      if v_slug is null then
        raise exception 'Referenced product_id (%) does not exist in public.products.', new.product_id;
      end if;
      if v_slug <> v_new_slug then
        raise exception 'Conflicting product_id (%) and product_slug (%) on INSERT into storefront_collection_products.', new.product_id, v_new_slug;
      end if;
      new.product_slug := v_slug;
    elsif new.product_id is not null then
      select p.slug into v_slug from public.products p where p.id = new.product_id;
      if v_slug is null then
        raise exception 'Referenced product_id (%) does not exist in public.products.', new.product_id;
      end if;
      new.product_slug := v_slug;
    elsif v_new_slug is not null then
      select p.id into v_id from public.products p where p.slug = v_new_slug;
      if v_id is null then
        raise exception 'Referenced product_slug (%) does not exist in public.products.', v_new_slug;
      end if;
      new.product_id := v_id;
      new.product_slug := v_new_slug;
    else
      raise exception 'Either product_id or product_slug must be provided in storefront_collection_products.';
    end if;
    return new;
  end if;

  -- tg_op = 'UPDATE'
  v_old_slug := nullif(btrim(old.product_slug), '');
  v_id_changed := (new.product_id is distinct from old.product_id);
  v_slug_changed := (v_new_slug is distinct from v_old_slug);

  -- Neither identifier changed: preserve existing relationship untouched
  if not v_id_changed and not v_slug_changed then
    return new;
  end if;

  if v_id_changed and v_slug_changed then
    if new.product_id is null or v_new_slug is null then
      raise exception 'Cannot clear only one identifier or set null identifiers on UPDATE in storefront_collection_products.';
    end if;
    select p.slug into v_slug from public.products p where p.id = new.product_id;
    if v_slug is null then
      raise exception 'Referenced product_id (%) does not exist in public.products.', new.product_id;
    end if;
    if v_slug <> v_new_slug then
      raise exception 'Conflicting product_id (%) and product_slug (%) on UPDATE in storefront_collection_products.', new.product_id, v_new_slug;
    end if;
    new.product_slug := v_slug;
  elsif v_id_changed then
    if new.product_id is null then
      raise exception 'product_id cannot be set to NULL on UPDATE in storefront_collection_products.';
    end if;
    select p.slug into v_slug from public.products p where p.id = new.product_id;
    if v_slug is null then
      raise exception 'Referenced product_id (%) does not exist in public.products.', new.product_id;
    end if;
    new.product_slug := v_slug;
  else
    -- Only product_slug changed
    if v_new_slug is null then
      raise exception 'product_slug cannot be set to empty/NULL on UPDATE in storefront_collection_products.';
    end if;
    select p.id into v_id from public.products p where p.slug = v_new_slug;
    if v_id is null then
      raise exception 'Referenced product_slug (%) does not exist in public.products.', v_new_slug;
    end if;
    new.product_id := v_id;
    new.product_slug := v_new_slug;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_sync_storefront_collection_product_ref on public.storefront_collection_products;
create trigger trg_sync_storefront_collection_product_ref
  before insert or update on public.storefront_collection_products
  for each row execute function public.sync_storefront_collection_product_ref();

-- Propagate product slug renames from public.products to storefront_collection_products
create or replace function public.sync_collection_slug_on_product_rename()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.slug is distinct from old.slug then
    update public.storefront_collection_products
    set product_slug = new.slug
    where product_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_collection_slug_on_product_rename on public.products;
create trigger trg_sync_collection_slug_on_product_rename
  after update of slug on public.products
  for each row execute function public.sync_collection_slug_on_product_rename();

-- ============================================================================
-- 4. Safe Deprecation Path for Legacy collections / collection_products
--    (Preserves legacy tables and existing rows; migrates cleanly if populated)
-- ============================================================================
insert into public.storefront_collections (slug, internal_name, public_title, description, status, display_order)
select
  c.slug,
  c.name,
  c.name,
  coalesce(c.description, ''),
  case when c.is_active then 'published' else 'draft' end,
  c.sort_order
from public.collections c
on conflict (slug) do nothing;

insert into public.storefront_collection_products (collection_id, product_id, product_slug, display_order)
select
  sc.id,
  p.id,
  p.slug,
  cp.sort_order
from public.collection_products cp
join public.collections c on c.id = cp.collection_id
join public.storefront_collections sc on sc.slug = c.slug
join public.products p on p.id = cp.product_id
on conflict (collection_id, product_slug) do nothing;

comment on table public.collections is '@deprecated Use public.storefront_collections instead (Directive 020B-R2).';
comment on table public.collection_products is '@deprecated Use public.storefront_collection_products instead (Directive 020B-R2).';

-- ============================================================================
-- 5. Seed ALKOTA Brand as Draft (No placeholder images, not published/indexed)
-- ============================================================================
insert into public.brands (
  slug,
  name,
  brand_kind,
  tagline,
  description,
  hero_image_url,
  hero_alt,
  brand_palette,
  visual_theme,
  priority_tier,
  disciplines,
  editorial_content,
  publication_status,
  is_indexed,
  sort_order,
  is_active
)
values (
  'alkota',
  'ALKOTA',
  'flagship',
  'ALKOTA Performance Engineering',
  'An independent British mountain bike engineering project built around one carbon all-mountain platform: Project 01.',
  null,
  null,
  '{"accent": "#E65B27"}'::jsonb,
  'editorial',
  'P1',
  array['All-Mountain', 'Enduro'],
  '{"headline": "ENGINEERED TO GO FURTHER.", "programmeStatus": "Pre-Production R00"}'::jsonb,
  'draft',
  false,
  1,
  true
)
on conflict (slug) do nothing;

-- ============================================================================
-- 6. Seed Initial CMS Pages (home & bikes) as Drafts with No Placeholder Imagery
-- ============================================================================
insert into public.cms_pages (
  slug,
  route_path,
  page_type,
  title,
  hero_image_url,
  mobile_hero_image_url,
  hero_focal_point,
  hero_overlay,
  blocks_json,
  status,
  published_at,
  published_version
)
values
(
  'home',
  '/',
  'homepage_section',
  'Peak Bikes — Main Homepage',
  null,
  null,
  'center center',
  'dark-gradient',
  '[]'::jsonb,
  'draft',
  null,
  0
),
(
  'bikes',
  '/bikes',
  'landing',
  'Shop Bikes Editorial Hub',
  null,
  null,
  'center center',
  'dark-gradient',
  '[]'::jsonb,
  'draft',
  null,
  0
)
on conflict (slug) do nothing;

-- ============================================================================
-- 7. Seed Initial Navigation Menus (header & footer) if absent
-- ============================================================================
insert into public.navigation_menus (location, items_json)
values
(
  'header',
  '[
    {"label":"Bikes","href":"/bikes"},
    {"label":"Components","href":"/components"},
    {"label":"Clothing","href":"/clothing"},
    {"label":"Helmets","href":"/helmets"},
    {"label":"Brands","href":"/brands"},
    {"label":"Bike Builder","href":"/builder"},
    {"label":"Services","href":"/services"}
  ]'::jsonb
),
(
  'footer',
  '[
    {"label":"Mountain Bikes","href":"/bikes/all"},
    {"label":"Electric MTBs","href":"/bikes/electric"},
    {"label":"Components","href":"/components"},
    {"label":"Mobile Bike Shop","href":"/mobile-bike-shop"},
    {"label":"Workshop Services","href":"/services"}
  ]'::jsonb
)
on conflict (location) do nothing;
