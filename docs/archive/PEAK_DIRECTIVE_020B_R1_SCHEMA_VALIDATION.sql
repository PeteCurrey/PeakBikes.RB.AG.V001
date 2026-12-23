-- Directive 020B-R1: Pre- and Post-Migration Schema Validation SQL
-- Run read-only checks before and after applying 202612220020b_media_merchandising_relationships.sql.

-- 1. Verify new columns and types exist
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

-- 2. Verify all foreign keys to storefront_media_assets use ON DELETE SET NULL (delete_rule = 'SET NULL')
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

-- 3. Verify trigger and unique index on storefront_collection_products
select indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename = 'storefront_collection_products';

select trigger_name, event_manipulation, action_timing
from information_schema.triggers
where event_object_schema = 'public'
  and event_object_table = 'storefront_collection_products';

-- 4. Verify no conflicting product_id / product_slug rows exist
select scp.id, scp.collection_id, scp.product_id, scp.product_slug, p.slug as actual_slug
from public.storefront_collection_products scp
left join public.products p on p.id = scp.product_id
where scp.product_id is not null
  and (p.id is null or p.slug <> scp.product_slug);

-- 5. Verify ALKOTA and initial CMS pages remain drafts with NULL placeholder images
select slug, publication_status, is_indexed, hero_image_url
from public.brands
where slug = 'alkota';

select slug, status, published_at, hero_image_url, mobile_hero_image_url
from public.cms_pages
where slug in ('home', 'bikes');

-- 6. Verify RLS is enabled and policies exist on cms_page_media
select relname, relrowsecurity
from pg_class
where relnamespace = 'public'::regnamespace
  and relname in ('cms_page_media', 'storefront_media_assets', 'cms_pages', 'storefront_collection_products');

select tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public'
  and tablename = 'cms_page_media';
