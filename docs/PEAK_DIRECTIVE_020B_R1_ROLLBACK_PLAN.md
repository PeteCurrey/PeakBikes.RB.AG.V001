# PEAK DIRECTIVE 020B-R1 — ROLLBACK PLAN

**Project:** Peak Bikes  
**Directive:** 020B-R1  
**Target Migration:** [`supabase/migrations/202612220020b_media_merchandising_relationships.sql`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/supabase/migrations/202612220020b_media_merchandising_relationships.sql)

---

## 1. Non-Destructive Rollback Procedure

Because `202612220020b_media_merchandising_relationships.sql` is strictly additive and preserves all pre-existing columns, URLs, and legacy tables, rolling back does not risk existing catalogue or order data.

Execute in a transaction only if rollback is required after deployment:

```sql
begin;

-- 1. Remove collection sync trigger and function
drop trigger if exists trg_sync_storefront_collection_product_ref on public.storefront_collection_products;
drop function if exists public.sync_storefront_collection_product_ref();
drop index if exists public.idx_storefront_collection_products_unique_pid;
drop index if exists public.idx_storefront_collection_products_product_id;

-- 2. Remove cms_page_media table and cms_pages media asset FKs
drop table if exists public.cms_page_media;

drop index if exists public.idx_cms_pages_hero_asset_id;
drop index if exists public.idx_cms_pages_mobile_hero_asset_id;
drop index if exists public.idx_cms_pages_banner_asset_id;
drop index if exists public.idx_cms_pages_editorial_asset_id;

alter table public.cms_pages
  drop column if exists hero_asset_id,
  drop column if exists mobile_hero_asset_id,
  drop column if exists banner_asset_id,
  drop column if exists editorial_asset_id;

-- 3. Remove media asset FKs on categories, brands, and product_media
drop index if exists public.idx_categories_featured_order;
alter table public.categories
  drop column if exists image_asset_id,
  drop column if exists display_order,
  drop column if exists is_featured;

drop index if exists public.idx_brands_logo_asset_id;
drop index if exists public.idx_brands_hero_asset_id;
alter table public.brands
  drop column if exists logo_asset_id,
  drop column if exists hero_asset_id;

drop index if exists public.idx_product_media_asset_id;
alter table public.product_media
  drop column if exists media_asset_id;

-- 4. Remove category/tags on storefront_media_assets
drop index if exists public.idx_storefront_media_category;
alter table public.storefront_media_assets
  drop constraint if exists chk_storefront_media_assets_category,
  drop column if exists category,
  drop column if exists tags;

-- 5. Remove seeded draft rows ONLY if they have not been customised in CMS
delete from public.brands where slug = 'alkota' and publication_status = 'draft' and hero_image_url is null;
delete from public.cms_pages where slug in ('home', 'bikes') and status = 'draft' and published_version = 0;
delete from public.navigation_menus where location in ('header', 'footer');

commit;
```

## 2. Post-Rollback Verification

- Confirm `products`, `product_variants`, `product_media`, `inventory_levels`, `brands` (18 original rows), `categories` (7 original rows), and `orders` are intact.
- Confirm `collections` and `collection_products` remain untouched.
