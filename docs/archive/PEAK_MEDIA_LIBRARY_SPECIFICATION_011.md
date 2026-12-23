# PEAK MEDIA LIBRARY SPECIFICATION 011

Implemented in [src/app/api/admin/merchandising/media/route.ts](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/admin/merchandising/media/route.ts) and [src/lib/admin/merchandising.ts](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/lib/admin/merchandising.ts).

- **Storage Buckets:** `brand-assets`, `product-media`, `documents` via server-side Supabase Storage client (service-role key never exposed to browser).
- **Validation (`validateMediaUpload`):**
  - Images: `image/jpeg`, `image/png`, `image/webp`, `image/avif`, `image/svg+xml` up to `8 MB`.
  - Video: `video/mp4`, `video/webm` up to `40 MB`.
- **Metadata & Responsive Delivery:** Stores `title`, `alt_text`, and `focal_point`; pages support independent `heroImageUrl` (desktop) and `mobileHeroImageUrl` (mobile via `<picture><source media="(max-width: 767px)" .../></picture>`).
- **Safe Deletion (`findMediaAssetUsages`):** Checks `cms_pages` (`hero_image_url`, `mobile_hero_image_url`, `blocks_json`) and `storefront_collections` before deleting. Returns HTTP `409 Conflict` if the asset is currently in use.
