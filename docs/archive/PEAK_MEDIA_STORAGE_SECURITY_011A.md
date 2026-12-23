# PEAK MEDIA STORAGE SECURITY 011A

## 1. Storage & Upload Controls Verified
- **Server-Side Upload Proxy:** `POST /api/admin/merchandising/media` requires `media:manage`; `SUPABASE_SERVICE_ROLE_KEY` is never exposed to browser clients.
- **Direct Storage RLS (`202612210024_merchandising_studio.sql`):**
  - `SELECT` on `storage.objects` allowed publicly for `brand-assets` and `product-media` (storefront delivery).
  - `INSERT`, `UPDATE`, and `DELETE` on `storage.objects` for `brand-assets` and `product-media` restricted strictly to `public.admin_has_permission('media:manage')`.
- **MIME & Size Validation (`validateMediaUpload`):**
  - Images: `image/jpeg`, `image/png`, `image/webp`, `image/avif`, `image/svg+xml` (`<= 8 MB`).
  - Video: `video/mp4`, `video/webm` (`<= 40 MB`).
- **Filename Sanitisation & Safe Deletion:** Filenames normalised (`[^a-zA-Z0-9._-]`), timestamp-prefixed under `merchandising/`. `DELETE` checks `findMediaAssetUsages` across `cms_pages` and `storefront_collections` and returns `409 Conflict` if in use.
