-- Directive 020B-R2: Pre- and Post-Migration Schema Validation & Diagnostic SQL
-- Run read-only checks before and after applying 202612220020b_media_merchandising_relationships.sql.

-- ============================================================================
-- A. PRE-MIGRATION DIAGNOSTICS (Run BEFORE applying migration)
-- ============================================================================

-- A1. Check for existing duplicate (collection_id, product_id) or slug collisions
select
  scp.collection_id,
  p.id as resolved_product_id,
  count(*) as membership_count,
  array_agg(scp.id) as row_ids,
  array_agg(scp.product_slug) as slugs
from public.storefront_collection_products scp
join public.products p on p.id = scp.product_id or (scp.product_id is null and scp.product_slug = p.slug)
group by scp.collection_id, p.id
having count(*) > 1;

-- A2. Identify unmatched product_slug rows that will keep product_id = NULL
select scp.id, scp.collection_id, scp.product_slug
from public.storefront_collection_products scp
left join public.products p on p.slug = scp.product_slug
where scp.product_id is null
  and p.id is null;

-- A3. Verify ON CONFLICT targets exist in target tables
select tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and (
    (tablename = 'navigation_menus' and indexdef ilike '%unique%' and indexdef ilike '%location%')
    or (tablename = 'storefront_collection_products' and indexdef ilike '%unique%' and indexdef ilike '%collection_id%' and indexdef ilike '%product_slug%')
  );

-- ============================================================================
-- B. POST-MIGRATION VALIDATION (Run AFTER applying migration)
-- ============================================================================

-- B1. Verify new columns and types exist
select table_name, column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and (
    (table_name = 'storefront_media_assets' and column_name in ('category', 'tags'))
    or (table_name = 'product_media' and column_name = 'media_asset_id')
    or (table_name = 'brands' and column_name in ('logo_asset_id', 'hero_asset_id'))
    or (table_name = 'categories' and column_name in ('image_asset_id', 'display_order', 'is_featured'))
    or (table_name = 'cms_pages' and column_name in ('hero_asset_id', 'mobile_hero_asset_id', 'banner_asset_id', 'editorial_asset_id'))
    or (table_name = 'cms_page_media' and column_name in ('page_id', 'media_asset_id', 'media_role'))
    or (table_name = 'storefront_collection_products' and column_name in ('product_id', 'product_slug'))
  )
order by table_name, column_name;

-- B2. Verify all foreign keys to storefront_media_assets use ON DELETE SET NULL
select
  tc.table_name,
  kcu.column_name,
  ccu.table_name as referenced_table,
  rc.delete_rule
from information_schema.table_constraints tc
join information_schema.key_column_usage kcu
  on tc.constraint_name = kcu.constraint_name and tc.table_schema = kcu.table_schema
join information_schema.constraint_column_usage ccu
  on tc.constraint_name = ccu.constraint_name and tc.table_schema = ccu.table_schema
join information_schema.referential_constraints rc
  on tc.constraint_name = rc.constraint_name and tc.table_schema = rc.constraint_schema
where tc.table_schema = 'public'
  and tc.constraint_type = 'FOREIGN KEY'
  and ccu.table_name = 'storefront_media_assets'
order by tc.table_name, kcu.column_name;

-- B3. Verify triggers and unique indexes on storefront_collection_products & products
select indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename = 'storefront_collection_products';

select event_object_table, trigger_name, event_manipulation, action_timing
from information_schema.triggers
where event_object_schema = 'public'
  and event_object_table in ('storefront_collection_products', 'products')
  and trigger_name in ('trg_sync_storefront_collection_product_ref', 'trg_sync_collection_slug_on_product_rename');

-- B4. Verify ALKOTA and initial CMS pages remain drafts with NULL placeholder images
select slug, publication_status, is_indexed, hero_image_url
from public.brands
where slug = 'alkota';

select slug, status, published_at, hero_image_url, mobile_hero_image_url
from public.cms_pages
where slug in ('home', 'bikes');

-- B5. Verify RLS is enabled and policies on cms_page_media are properly scoped
select relname, relrowsecurity
from pg_class
where relnamespace = 'public'::regnamespace
  and relname = 'cms_page_media';

select tablename, policyname, cmd, roles, qual
from pg_policies
where schemaname = 'public'
  and tablename = 'cms_page_media';
