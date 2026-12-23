# PEAK DIRECTIVE 020B-R2 — ROLLBACK PLAN

**Project:** Peak Bikes  
**Directive:** 020B-R2  
**Target Migration:** [`supabase/migrations/202612220020b_media_merchandising_relationships.sql`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/supabase/migrations/202612220020b_media_merchandising_relationships.sql)

---

## Stage A — Before Deployment

- **Action:** No database changes required. Simply do not apply `202612220020b_media_merchandising_relationships.sql`.

---

## Stage B — After Deployment, Before Application Adoption

Only execute Stage B if the migration was just applied and **no application writes** have populated the new structures. Always run the pre-check queries first; abort if any row count is `> 0`.

### Pre-Checks (Must All Return `0`)
```sql
select count(*) from public.cms_page_media;
select count(*) from public.cms_pages where hero_asset_id is not null or mobile_hero_asset_id is not null or banner_asset_id is not null or editorial_asset_id is not null;
select count(*) from public.product_media where media_asset_id is not null;
select count(*) from public.brands where logo_asset_id is not null or hero_asset_id is not null;
select count(*) from public.categories where image_asset_id is not null;
```

### Stage B Structural Teardown (Only When Pre-Checks = 0)
```sql
begin;

drop trigger if exists trg_sync_collection_slug_on_product_rename on public.products;
drop function if exists public.sync_collection_slug_on_product_rename();
drop trigger if exists trg_sync_storefront_collection_product_ref on public.storefront_collection_products;
drop function if exists public.sync_storefront_collection_product_ref();
drop index if exists public.idx_storefront_collection_products_unique_pid;
drop index if exists public.idx_storefront_collection_products_product_id;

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

drop index if exists public.idx_storefront_media_category;
alter table public.storefront_media_assets
  drop constraint if exists chk_storefront_media_assets_category,
  drop column if exists category,
  drop column if exists tags;

commit;
```

> **Important:** Stage B does **NOT** delete `navigation_menus`, `cms_pages`, `brands` (`alkota`), or any pre-existing records.

---

## Stage C — After Application Adoption (Data-Preserving Forward-Fix Strategy)

Once the application has written data to `cms_page_media`, `*_asset_id` columns, `category`/`tags`, or `storefront_collection_products.product_id`, **dropping tables or columns would be destructive** and is **prohibited**.

Instead, use a controlled **forward-fix** strategy:
1. **Trigger / Constraint Issue:** Disable or replace `trg_sync_storefront_collection_product_ref` via `CREATE OR REPLACE FUNCTION` in a hotfix migration without dropping `product_id` data.
2. **RLS / Permission Issue:** Adjust `cms_page_media` policies via `DROP POLICY` + `CREATE POLICY` without dropping the table.
3. **Application Regression:** Roll back the Next.js deployment in Vercel; existing URL columns (`logo_url`, `hero_image_url`, `url`, `product_slug`) remain intact for backward compatibility.
