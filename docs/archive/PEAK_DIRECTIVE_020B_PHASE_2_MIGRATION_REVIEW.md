# PEAK DIRECTIVE 020B — PHASE 2 MIGRATION REVIEW

**Project:** Peak Bikes  
**Directive:** 020B (Part B)  
**Migration File:** [`supabase/migrations/202612220020b_media_merchandising_relationships.sql`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/supabase/migrations/202612220020b_media_merchandising_relationships.sql)  
**Execution Status:** **NOT APPLIED** (Prepared for owner review only)

---

## 1. Schema Changes & Affected Tables

| Table | Change | Existing Data Impact |
| :--- | :--- | :--- |
| `public.storefront_media_assets` | Add `category` (`text NOT NULL DEFAULT 'general'` with `CHECK` constraint) and `tags` (`text[] NOT NULL DEFAULT '{}'`), plus `idx_storefront_media_category`. | 0 rows in live DB; additive with safe defaults. |
| `public.product_media` | Add nullable `media_asset_id uuid REFERENCES public.storefront_media_assets(id) ON DELETE SET NULL` + partial index `idx_product_media_asset_id`. | 31 existing rows preserved; `media_asset_id` starts `NULL`. |
| `public.brands` | Add nullable `logo_asset_id` and `hero_asset_id` referencing `public.storefront_media_assets(id) ON DELETE SET NULL` + partial indexes. | 18 existing rows preserved; existing `logo_url`/`hero_image_url` untouched. |
| `public.categories` | Add nullable `image_asset_id` referencing `public.storefront_media_assets(id) ON DELETE SET NULL`, `display_order int NOT NULL DEFAULT 0`, `is_featured boolean NOT NULL DEFAULT false` + index. | 7 existing rows preserved. |
| `public.storefront_collection_products` | Ensure `product_id uuid REFERENCES public.products(id) ON DELETE CASCADE` (already present from `20261221203000`), add `idx_storefront_collection_products_product_id`, and backfill `product_id` where `product_slug` matches `public.products.slug`. | 0 rows in live DB; unresolved slugs remain `NULL` (no fabricated mappings). |
| `public.collections` & `public.collection_products` | Non-destructive migration of any rows into `storefront_collections` / `storefront_collection_products` via `ON CONFLICT DO NOTHING`, plus `@deprecated` table comments. | 0 rows in live DB; legacy tables are **NOT dropped**. |
| `public.brands` (seed) | Insert `alkota` (`brand_kind = 'flagship'`, `priority_tier = 'P1'`, `publication_status = 'published'`, `is_indexed = true`) with `ON CONFLICT (slug) DO NOTHING`. | Non-destructive; no overwrite if `alkota` already exists. |
| `public.cms_pages` (seed) | Insert initial `home` (`homepage_section`) and `bikes` (`landing`) pages with `ON CONFLICT (slug) DO NOTHING`. | 0 rows in live DB; safe idempotent seed. |
| `public.navigation_menus` (seed) | Insert initial `header` and `footer` menus with `ON CONFLICT (location) DO NOTHING`. | 0 rows in live DB; safe idempotent seed. |

---

## 2. Backfill, Data Preservation & RLS Implications

- **Backfill Behaviour:** `UPDATE public.storefront_collection_products` only sets `product_id = p.id` where `scp.product_id IS NULL` and `scp.product_slug = p.slug`. Unresolved slugs are left untouched (`NULL`).
- **Data Preservation:** Zero `DROP TABLE`, `DROP COLUMN`, `TRUNCATE`, or `DELETE` statements. All existing `products`, `brands`, `categories`, `product_variants`, `inventory_levels`, and legacy `collections` rows remain intact.
- **RLS & Permissions:** No existing RLS policies are modified or weakened. All new columns inherit the existing table RLS policies (`Public read ...` / `Admin manage ...`). `alkota` satisfies `chk_brands_index_requires_published` (`is_indexed = true` with `publication_status = 'published'`).

---

## 3. Deployment Risks & Rollback Approach

- **Risks:**
  1. `alkota` seed references `/images/brands/alkota/project-01/project01-glacier-white.jpg` and `home`/`bikes` seeds reference `/images/editorial/hero-trail-line.jpg` & `/peak-bikes-hero.png` until Phase 3 Media CMS migrates those assets to Supabase Storage.
  2. `brands` `alkota` row will immediately appear in `getPublishedStorefrontBrands()` once applied (`publication_status = 'published'`).
- **Rollback:**
  - All `ADD COLUMN` changes can be reversed via `ALTER TABLE ... DROP COLUMN IF EXISTS ...` without data loss.
  - Seeded rows (`alkota`, `home`, `bikes`, `header`, `footer`) can be removed by `slug`/`location` if needed.

---

## 4. Exact SQL Execution Instructions (When Approved)

Do **not** run until explicitly approved by the project owner. When approved:

```bash
# Review diff first
supabase db diff

# Apply via Supabase CLI (or Supabase Dashboard SQL Editor)
supabase db push
```
