# PEAK CONTENT MANAGEMENT SCHEMA 011

Version-controlled migration: [202612210024_merchandising_studio.sql](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/supabase/migrations/202612210024_merchandising_studio.sql) *(not applied to production)*.

## 1. Tables Extended
- **`public.cms_pages`**: Added `in_review` status, `route_path`, `mobile_hero_image_url`, `hero_focal_point`, `hero_overlay`, `submitted_for_review_at`, `approved_by`, and `published_version`.
- **`public.cms_page_revisions`**: Added `status` and `change_summary`.

## 2. New Tables
- **`public.storefront_media_assets`**: Tracks `bucket`, `storage_path`, `public_url`, `media_type` (`image` | `video`), `title`, `alt_text`, `focal_point`, `mime_type`, `file_size_bytes`.
- **`public.storefront_collections`**: Tracks `slug`, `internal_name`, `public_title`, `description`, `hero_image_url`, `mobile_hero_image_url`, `status`, `display_order`, `starts_at`, `ends_at`, `scheduled_publish_at`, `published_at`, and SEO metadata.
- **`public.storefront_collection_products`**: Ordered many-to-many join referencing `products(id)` and `product_slug`.
- **`public.storefront_merchandising_config`**: Key-value JSONB store for global featured product slugs, new arrivals, and featured brand slugs.

## 3. Structured Block Schema (`src/lib/admin/merchandising.ts`)
10 validated block types (`cinematic_hero`, `editorial_image_text`, `category_discovery_grid`, `featured_product_showcase`, `featured_brand_collection`, `riding_discipline_discovery`, `promotional_banner`, `editorial_article_collection`, `buying_guide`, `final_cta`). No arbitrary HTML execution; `stripUnsafeMarkup` strips `<script>`, `<iframe>`, `on*=`, and `javascript:`.
