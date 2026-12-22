# PEAK DIRECTIVE 020B-R1 — MIGRATION HARDENING & PRODUCTION DATA INTEGRITY REVIEW

**Project:** Peak Bikes  
**Directive:** 020B-R1  
**Migration:** [`supabase/migrations/202612220020b_media_merchandising_relationships.sql`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/supabase/migrations/202612220020b_media_merchandising_relationships.sql)  
**Status:** Prepared for owner review — **NOT APPLIED TO PRODUCTION**

---

## 1. Revisions Applied Since 020B

1. **ALKOTA Brand Seed Hardened:** Changed `publication_status = 'draft'`, `is_indexed = false`, and `hero_image_url = NULL` / `hero_alt = NULL` (zero placeholder image paths). Publishing and indexing are strictly controlled by the admin CMS.
2. **Initial CMS Pages Hardened:** `home` and `bikes` in `cms_pages` are seeded as `status = 'draft'`, `published_at = NULL`, `published_version = 0`, `hero_image_url = NULL`, `mobile_hero_image_url = NULL`, and `blocks_json = '[]'::jsonb`. No homepage or category content is published by the migration.
3. **CMS Media Relationships Added:**
   - Added nullable FKs on `cms_pages` (`hero_asset_id`, `mobile_hero_asset_id`, `banner_asset_id`, `editorial_asset_id`) with `ON DELETE SET NULL`.
   - Added `public.cms_page_media` (`page_id`, `media_asset_id` `ON DELETE SET NULL`, `block_id`, `media_role`, `sort_order`) for repeatable section, banner, and editorial media slots with proper RLS (`Public read published cms_page_media`, `Admin manage cms_page_media`).
4. **Collection Integrity & Compatibility Strategy:**
   - `storefront_collection_products.product_id` (`uuid REFERENCES public.products(id) ON DELETE CASCADE`) is reinforced with unique partial index `idx_storefront_collection_products_unique_pid` on `(collection_id, product_id)` and trigger `trg_sync_storefront_collection_product_ref` which syncs `product_id` <-> `product_slug` and **raises an exception** if both are provided with conflicting targets.
   - **Cascade Assessment:** `ON DELETE CASCADE` on `storefront_collection_products.product_id` is safe because collection memberships are live merchandising slots, whereas historical financial/order records are preserved via immutable snapshots in `order_items`. Routine product retirement should still use `status = 'archived'`.
   - **Compatibility Strategy:** Existing application code in [`src/app/api/admin/merchandising/collections/route.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/admin/merchandising/collections/route.ts) already resolves `productSlugs` to `product_id` and inserts both. The trigger guarantees consistency even if older callers omit `product_id`. Legacy `collections` and `collection_products` (0 rows in live DB) are preserved with `@deprecated` comments.

---

## 2. Media Asset Integrity Review (Upload & Deletion APIs)

Inspecting [`src/app/api/admin/media/upload/route.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/admin/media/upload/route.ts) and [`src/app/api/admin/merchandising/media/route.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/admin/merchandising/media/route.ts) revealed three Phase 3 API gaps that must be remediated alongside this schema:

1. **Orphaned Storage Files on Failed DB Insert:** In `/api/admin/merchandising/media` `POST`, if `db.from('storefront_media_assets').insert(...)` fails after `db.storage.from(bucket).upload(...)` succeeds, the uploaded file is left orphaned in Storage. **Required fix:** Call `db.storage.from(bucket).remove([storagePath])` in the `dbError` branch before returning `400/500`.
2. **Unregistered Product Uploads:** `/api/admin/media/upload` uploads to `product-media` / `brand-assets` / `documents` without inserting into `storefront_media_assets`. **Required fix:** Register every upload in `storefront_media_assets` (with rollback removal from Storage on DB error).
3. **Incomplete Usage Validation on `DELETE`:** `/api/admin/merchandising/media` `DELETE` currently checks `findMediaAssetUsages()` only against `cms_pages` (`hero_image_url`, `mobile_hero_image_url`, `blocks_json`) and `storefront_collections`. **Required fix:** Extend usage checks before deletion to also query `product_media` (`media_asset_id` / `url`), `brands` (`logo_asset_id`, `hero_asset_id`, `logo_url`, `hero_image_url`), `categories` (`image_asset_id`, `image_url`), `cms_page_media` (`media_asset_id`), `cms_pages` (`hero_asset_id`, `mobile_hero_asset_id`, `banner_asset_id`, `editorial_asset_id`), and `seo_metadata` (`og_image_url`).

---

## 3. Schema, RLS & Storage Validation Summary

- **Preconditions:** Migration explicitly aborts if `storefront_media_assets`, `cms_pages`, `storefront_collections`, or `storefront_collection_products` do not exist.
- **RLS:** `cms_page_media` enables RLS and grants `SELECT` to `anon, authenticated` (filtered to `cms_pages.status = 'published'` or `cms:read`), and `INSERT/UPDATE/DELETE` to `authenticated` with `public.admin_has_permission('cms:write')`.
- **Search Path:** `sync_storefront_collection_product_ref()` sets `search_path = public` cleanly.
- **Validation SQL:** See [`docs/PEAK_DIRECTIVE_020B_R1_SCHEMA_VALIDATION.sql`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/docs/PEAK_DIRECTIVE_020B_R1_SCHEMA_VALIDATION.sql).
