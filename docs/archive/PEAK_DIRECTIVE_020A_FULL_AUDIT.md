# PEAK DIRECTIVE 020A — FULL ECOMMERCE DATA INTEGRITY AUDIT

**Project:** Peak Bikes  
**Directive:** 020A  
**Date:** 2026-12-22  
**Status:** Audit & Blueprint Complete (No destructive production changes applied)

---

## 1. Executive Summary

Peak Bikes has a substantial Next.js 16 + Supabase + Stripe architecture already scaffolded across 110 public Postgres tables, 45+ admin API routes, and a full App Router storefront. However, the platform currently operates as a **partially connected demonstration storefront** rather than a genuine commercial retailer:

1. **Catalogue Data Integrity:** All **31** `products` rows in live Supabase were seeded directly from the static demo dataset [`src/data/products.js`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/data/products.js) via [`scripts/seed-supabase.mjs`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/scripts/seed-supabase.mjs). Zero genuine commercial product records with verified photography exist. All 31 products reuse 5 stock `images.unsplash.com` URLs.
2. **Brand & Category Disconnection:** All **18** `brands` rows in live Supabase have `logo_url = NULL` and `publication_status = 'draft'`. Because [`getPublishedStorefrontBrands()`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/lib/storefront/catalogue.ts#L152-L200) filters `publication_status = 'published'`, **0 brands** are served to the storefront. Meanwhile, the flagship brand `ALKOTA` is hardcoded in [`src/lib/brands/ecosystem.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/lib/brands/ecosystem.ts) and absent from the `brands` table. All **7** `categories` rows have `image_url = NULL`.
3. **Storefront & PDP Hardcoding:** [`src/views/PdpPage.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/views/PdpPage.jsx) ignores `product.gallery`, hardcodes 3 Unsplash URLs in the product gallery, and falls back to `products[0]` on unknown slugs instead of rendering a 404. [`src/views/HomePage.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/views/HomePage.jsx) hardcodes `SHOPPING_CATEGORIES`, hero/editorial banners, and [`src/components/sections/NewsletterBanner.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/components/sections/NewsletterBanner.jsx) (which has an Unsplash background and a non-persisting form).
4. **Checkout & Stripe Blockers:**
   - [`src/context/CartContext.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/context/CartContext.jsx) `addToCart(product, quantity, size)` never stores `variantId`, while [`src/components/checkout/EmbeddedCheckoutClient.tsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/components/checkout/EmbeddedCheckoutClient.tsx#L45-L57) requires `i.variantId || i.product?.variantId`. Every storefront basket item is therefore rejected before reaching `/api/checkout`.
   - [`src/app/api/checkout/route.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/checkout/route.ts#L447) gates Stripe session creation behind `isStripeTestModeConfigured()`, and `EmbeddedCheckoutClient.tsx` gates `loadStripe(pk)` behind `pk.startsWith('pk_test_')`. **Live production Stripe keys (`sk_live_` / `pk_live_`) are actively blocked.**
5. **CMS & Merchandising Gaps:** `cms_pages`, `storefront_merchandising_config`, `storefront_media_assets`, `storefront_collections`, `navigation_menus`, and `seo_metadata` all contain **0 rows** in live Supabase. Admin routes `/admin/website/homepage` and `/admin/website/navigation` are read-only stubs. Storage buckets `product-media`, `brand-assets`, and `documents` contain **0 files**.

---

## 2. Live Database Audit Summary

| Table | Live Row Count | Integrity Classification | Key Finding |
| :--- | :---: | :--- | :--- |
| `products` | 31 | 31 Mock / Demo, 0 Genuine | 100% match to `src/data/products.js`; all use 5 Unsplash URLs |
| `product_variants` | 49 | 49 Demo SKUs | Valid `PB-*` SKUs and `price_gbp > 0`, seeded from static demo |
| `product_media` | 31 | 31 Demo / Stock | 1 row per product; all point to `images.unsplash.com` |
| `inventory_levels` | 49 | 49 Demo | All linked to 1 default `stock_locations` row |
| `brands` | 18 | Incomplete / Unpublished | All `logo_url = NULL`, `publication_status = 'draft'` |
| `categories` | 7 | Incomplete | All `image_url = NULL` |
| `cms_pages` | 0 | Empty | No homepage, category, or brand CMS pages persisted |
| `storefront_merchandising_config` | 0 | Empty | Homepage/featured merchandising falls back to hardcoded arrays |
| `storefront_media_assets` | 0 | Empty | Media library unpopulated; 0 files in public buckets |
| `storefront_collections` / `collections` | 0 / 0 | Empty + Duplicated | Two parallel collection schemas exist; neither has data |
| `navigation_menus` | 0 | Empty | Header/MegaMenu/MobileDrawer read static `src/data/` |
| `seo_metadata` / `url_redirects` | 0 / 0 | Empty | SEO metadata relies on static page constants |
| `orders` / `order_items` | 0 / 0 | Empty | No live or test orders persisted |

---

## 3. Repository Audit Summary

- **Legacy Dual-Framework Artifacts:** `src/main.jsx`, `src/App.jsx`, `index.html`, `vite.config.js` remain alongside Next.js 16 App Router (`src/app/`), and `react-router-dom` is still in `package.json`.
- **Static Data Files (`src/data/`):** 6 files totalling **2,790 lines** (`products.js`, `brands.js`, `promos.js`, `navigation.js`, `mega-menu.ts`, `bikes-editorial.ts`).
- **Hardcoded Image References:** **145** occurrences of `images.unsplash.com` or `/images/` across **19** source files (excluding tests).
- **Disconnected Storefront Components:** `HomePage.jsx`, `CinematicHero.jsx`, `NewsletterBanner.jsx`, `PdpPage.jsx` (gallery & slug fallback), `PlpPage.jsx` (hardcoded filter facets), `BrandsPage.jsx` (hardcoded `brandDescriptions`), `ExploreNavigation.tsx` (imports `PEAK_MEGA_MENU`), `MobileDrawer.jsx` (imports `navigation.js`), `BikesLandingView.tsx` & `CategoryLandingView.tsx` (import `bikes-editorial.ts`).

---

## 4. Security & RBAC Assessment

- **Service-Role Isolation:** `SUPABASE_SERVICE_ROLE_KEY` is confined to server-side modules (`src/lib/supabase/server.ts`, `src/app/api/inquiries/route.ts`, `src/lib/chatbot/retention.ts`). No `NEXT_PUBLIC_` exposure found.
- **RBAC & MFA:** 8 roles (`owner`, `store_manager`, `inventory_manager`, `order_fulfilment`, etc.), 34 permissions, and 121 `role_permissions` mappings are seeded in live DB. Admin routes enforce `requireAdminSession()` and MFA.
- **Critical Auth/Security Risks:**
  1. `src/app/(admin)/admin/(protected)/layout.tsx` grants `owner` preview permissions when Supabase is unconfigured (`ctx.status === 'unconfigured'`). Must fail closed in production.
  2. `src/app/api/inquiries/route.ts` falls back to `NEXT_PUBLIC_SUPABASE_ANON_KEY` if `SUPABASE_SERVICE_ROLE_KEY` is missing, and uses in-memory rate limiting (`ipBuckets`) which does not persist across serverless instances.
  3. `src/app/api/admin/media/upload/route.ts` uploads directly to Supabase Storage without registering assets in `storefront_media_assets`, creating untracked/orphaned files.
