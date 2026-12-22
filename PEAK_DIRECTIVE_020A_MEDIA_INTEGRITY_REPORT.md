# PEAK DIRECTIVE 020A — MEDIA INTEGRITY REPORT

**Project:** Peak Bikes  
**Directive:** 020A  
**Date:** 2026-12-22  

---

## 1. Live Supabase Storage Audit

| Bucket ID | Public | Top-Level Files | Intended Purpose | Current State |
| :--- | :---: | :---: | :--- | :--- |
| `product-media` | `true` | **0** | Product primary & gallery imagery | Empty — no commercial product photos uploaded |
| `brand-assets` | `true` | **0** | Brand logos, hero banners, editorial media | Empty — `brands.logo_url` is `NULL` for all 18 rows |
| `documents` | `true` | **0** | Product manuals, geometry charts, spec sheets | Empty — `product_documents` has 0 rows |
| `customer-documents` | `false` | 1 (`orders/`) | Private order invoices & customer dossiers | Active (private bucket) |

**`storefront_media_assets` table:** **0 rows**.

---

## 2. Commercial Imagery Integrity Findings

1. **100% Stock Placeholder Product Imagery:**
   - All **31** rows in `products` and **31** rows in `product_media` point to just **5** distinct `images.unsplash.com` URLs (`photo-1571068316344`, `photo-1541625602330`, `photo-1594736797933`, `photo-1558618666`, `photo-1485965120184`).
   - [`src/views/PdpPage.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/views/PdpPage.jsx#L55-L61) ignores `product.gallery` and injects 3 hardcoded Unsplash URLs into every product page.
2. **Missing Brand Logos & Category Imagery:**
   - All 18 `brands` rows have `logo_url = NULL`.
   - All 7 `categories` rows have `image_url = NULL`.
   - [`src/views/HomePage.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/views/HomePage.jsx#L19-L50) hardcodes local `/images/` paths for `SHOPPING_CATEGORIES` and editorial banners.
3. **Disconnected Upload Endpoints:**
   - [`src/app/api/admin/media/upload/route.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/admin/media/upload/route.ts) uploads files to `product-media` / `brand-assets` / `documents` **without** inserting a row into `storefront_media_assets`. Any file uploaded via `ProductEditor` is therefore invisible to the Media Library (`/admin/merchandising/media`) and has no usage tracking or safe deletion protection.
   - [`src/app/api/admin/merchandising/media/route.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/admin/merchandising/media/route.ts) *does* insert into `storefront_media_assets` and checks usages against `cms_pages` and `storefront_collections`, **but** `findMediaAssetUsages()` does **not** check `product_media`, `brands` (`logo_url`, `hero_image_url`), `categories` (`image_url`), or `seo_metadata` (`og_image_url`).
4. **Orphaned & Untracked Local Assets:**
   - `public/images/` contains static editorial, login, mobile-workshop, and ALKOTA brand assets referenced by 145 hardcoded paths in `src/`.

---

## 3. Centralised Media CMS Target Design

1. **Single Media Registry (`storefront_media_assets`):**
   - Route **all** admin uploads (`/api/admin/media/upload` and `/api/admin/merchandising/media`) through one shared service that uploads to Supabase Storage (`product-media`, `brand-assets`, `documents`) and creates a `storefront_media_assets` record with `title`, `alt_text`, `category` (`product`, `brand`, `category`, `banner`, `editorial`, `document`), `focal_point`, `mime_type`, and `file_size_bytes`.
2. **Media Picker Modal in All Editors:**
   - Embed a reusable Media Picker component inside `ProductEditor` (galleries + primary image), `AdminBrandsManager` (logo + hero), Category Editor, and Homepage/CMS Block Editor so admins can either pick from existing `storefront_media_assets` or upload new assets inline.
3. **Full Usage Validation Before Deletion:**
   - Extend `findMediaAssetUsages()` to check:
     - `product_media` (`url`, `media_asset_id`)
     - `brands` (`logo_url`, `hero_image_url`)
     - `categories` (`image_url`)
     - `cms_pages` (`hero_image_url`, `mobile_hero_image_url`, `blocks_json`)
     - `storefront_collections` (`hero_image_url`, `mobile_hero_image_url`)
     - `seo_metadata` (`og_image_url`)
   - Block deletion (`409 Conflict`) if any active reference exists, returning the exact entity list so admins can reassign before deleting.
4. **Storage RLS Policies:**
   - Existing policies in `20261221203000_merchandising_studio.sql` allow public `SELECT` on `product-media` / `brand-assets` / `documents` and admin-only `INSERT`/`UPDATE`/`DELETE` via `is_admin_user()`. Verify `documents` bucket MIME allowlist and file size limits match PDF/spec-sheet requirements.
