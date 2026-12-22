# PEAK DIRECTIVE 020A — DATABASE RELATIONSHIP MAP

**Project:** Peak Bikes  
**Directive:** 020A  
**Date:** 2026-12-22  

---

## 1. Authoritative Commerce Entity-Relationship Architecture

Peak Bikes must converge on **one authoritative Supabase catalogue** anchored on `products` and `product_variants`, eliminating duplicate tables and static fallbacks.

```mermaid
erDiagram
  brands ||--o{ products : "brand_id"
  brands ||--o{ brand_featured_products : "brand_id"
  brands ||--o{ brand_relations : "brand_id"
  categories ||--o{ products : "category_id (primary)"
  categories ||--o{ product_categories : "category_id (M2M)"
  products ||--o{ product_categories : "product_id"
  products ||--o{ product_variants : "product_id"
  products ||--o{ product_media : "product_id"
  products ||--o{ product_documents : "product_id"
  products ||--o{ product_relations : "product_id / related_product_id"
  products ||--o{ product_reviews : "product_id"
  product_variants ||--o{ inventory_levels : "variant_id"
  stock_locations ||--o{ inventory_levels : "location_id"
  product_variants ||--o{ inventory_movements : "variant_id"
  storefront_media_assets ||--o{ product_media : "media_asset_id (NEW FK)"
  storefront_media_assets ||--o{ brands : "logo_asset_id / hero_asset_id (NEW FK)"
  storefront_media_assets ||--o{ categories : "image_asset_id (NEW FK)"
  storefront_collections ||--o{ storefront_collection_products : "collection_id"
  products ||--o{ storefront_collection_products : "product_id (NEW FK)"
  orders ||--o{ order_items : "order_id"
  product_variants ||--o{ order_items : "variant_id"
  orders ||--o{ order_payments : "order_id"
  orders ||--o{ order_refunds : "order_id"
  orders ||--o{ order_fulfilments : "order_id"
```

---

## 2. Existing Tables & Duplicate Schema Audit

| Domain | Authoritative Table(s) | Duplicate / Legacy Table(s) | Resolution |
| :--- | :--- | :--- | :--- |
| **Products & SKUs** | `products`, `product_variants` | `src/data/products.js` | Retire `src/data/products.js`; keep `products` + `product_variants`. |
| **Categories** | `categories`, `product_categories` | `BIKE_CATEGORIES` in `src/data/bikes-editorial.ts` | Add `image_asset_id`, `display_order`, `is_featured` to `categories`. |
| **Brands** | `brands`, `brand_featured_products`, `brand_relations` | `src/data/brands.js`, `src/lib/brands/ecosystem.ts` | Seed `alkota` into `brands` (`brand_kind = 'flagship'`); deprecate static files. |
| **Inventory** | `stock_locations`, `inventory_levels`, `inventory_movements` | `product_variants.stock_count` (denormalised) | Keep `inventory_levels.available_to_sell` authoritative; sync `stock_count` via trigger or RPC. |
| **Collections** | `storefront_collections`, `storefront_collection_products` | `collections`, `collection_products` (from `0003`) | **Duplicate pair!** Deprecate `collections`/`collection_products` (0 rows) and standardize on `storefront_collections`. |
| **Media Library** | `storefront_media_assets`, `product_media` | `products.image_url`, `products.gallery` | Link `product_media.media_asset_id` -> `storefront_media_assets.id`; treat `product_media` as authoritative gallery. |
| **Homepage & CMS** | `cms_pages`, `cms_page_revisions`, `storefront_merchandising_config`, `navigation_menus` | Hardcoded JSX in `HomePage.jsx`, `CinematicHero.jsx`, `mega-menu.ts`, `navigation.js` | Persist `home` + landing pages in `cms_pages`; store menus in `navigation_menus`. |
| **SEO & Redirects** | `seo_metadata`, `url_redirects` | Static `SUBCAT_SEO` in `bikes/[subcat]/page.tsx` | Populate `seo_metadata` for products, brands, categories, and CMS pages. |

---

## 3. Missing Database Relationships & Schema Gaps

1. **Media Asset Referential Integrity (`storefront_media_assets`):**
   - Currently `product_media.url`, `brands.logo_url`, `brands.hero_image_url`, `categories.image_url`, and `cms_pages.hero_image_url` are unvalidated text URLs.
   - **Required:** Add nullable FK columns (`media_asset_id` on `product_media`; `logo_asset_id`, `hero_asset_id` on `brands`; `image_asset_id` on `categories`) referencing `storefront_media_assets(id) ON DELETE SET NULL`, plus `category` / `tags` columns on `storefront_media_assets` for media library filtering.
2. **Collections Product FK:**
   - `storefront_collection_products` currently links by `product_slug` (text) rather than `product_id` (UUID FK). Renaming a product slug silently breaks collection membership.
   - **Required:** Add `product_id uuid REFERENCES products(id) ON DELETE CASCADE` (backfilled from `product_slug`).
3. **Newsletter Subscribers:**
   - `NewsletterBanner.jsx` has no backing table or API route.
   - **Required:** Either route newsletter signups to `leads` / `customer_consents` with `source = 'newsletter_banner'` or add a dedicated `newsletter_subscribers` table (reusing `leads` + `customer_consents` avoids duplicate tables).
4. **Homepage Merchandising Config:**
   - `storefront_merchandising_config` exists (0 rows) and supports `featured_product_slugs`, `new_arrival_slugs`, `featured_brand_slugs`, `campaign_priority_collection_slug`.
   - **Required:** Add `featured_category_slugs jsonb` and `deal_product_slugs jsonb` (or manage via `cms_pages` `slug = 'home'` `blocks_json`).
5. **ProductVariant `stock_count` Sync:**
   - `getPublishedStorefrontProducts()` reads `product_variants.stock_count`, whereas `reserve_order_stock()` / `inventory_levels` updates `inventory_levels.available_to_sell`.
   - **Required:** Ensure `getPublishedStorefrontProducts()` reads `inventory_levels.available_to_sell` (or keep `product_variants.stock_count` synchronised via DB trigger on `inventory_levels`).
