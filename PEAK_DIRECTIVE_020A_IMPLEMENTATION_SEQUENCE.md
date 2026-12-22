# PEAK DIRECTIVE 020A — IMPLEMENTATION SEQUENCE

**Project:** Peak Bikes  
**Directive:** 020A  
**Date:** 2026-12-22  

---

## Phased Delivery Roadmap

### Phase 1: Critical Checkout, Stripe & Security Fixes (Blocker Removal)
**Complexity:** Low–Medium (1–2 days)
1. **Fix `CartContext.jsx` + All `addToCart` Callers (`PdpPage.jsx`, `QuickViewModal.jsx`, `ProductCard.jsx`, `EditorialProductShowcase.tsx`, `UnifiedBikeBuilder.tsx`):**
   - Resolve the selected `variant` (`variant.id`, `variant.sku`, `variant.price`, `variant.title`) from `product.variants` and store `variantId` + `sku` on every cart item.
   - Update `CartDrawer.jsx` and `EmbeddedCheckoutClient.tsx` to display variant title/SKU and send `variantId` to `/api/checkout`.
2. **Fix Stripe Environment Gating (`stripe-client.ts`, `checkout/route.ts`, `checkout/session/route.ts`, `EmbeddedCheckoutClient.tsx`):**
   - Add `isStripeCheckoutConfigured()` (allows `mode === 'test'` in non-prod and `mode === 'live'` in `VERCEL_ENV === 'production'`).
   - Update `EmbeddedCheckoutClient.tsx` to accept `pk_live_` when `NODE_ENV === 'production'` (or `NEXT_PUBLIC_VERCEL_ENV === 'production'`) and `pk_test_` otherwise.
3. **Sync Storefront Stock with `inventory_levels`:**
   - Update `getPublishedStorefrontProducts()` to compute `stockCount` from `inventory_levels.available_to_sell` (falling back to `product_variants.stock_count` only if no `inventory_levels` row exists) or add a Postgres trigger keeping `product_variants.stock_count` synced.
4. **Security Hardening:**
   - Fail closed in `src/app/(admin)/admin/(protected)/layout.tsx` when `NODE_ENV === 'production'`.
   - Remove `NEXT_PUBLIC_SUPABASE_ANON_KEY` fallback in `src/app/api/inquiries/route.ts`.

### Phase 2: Database Schema Consolidation & Non-Destructive Migrations
**Complexity:** Medium (1–2 days) *(Requires explicit approval before applying to production)*
1. **Media & Collection FK Migration:**
   - Add `category` & `tags` to `storefront_media_assets`.
   - Add nullable FKs `media_asset_id` on `product_media`, `logo_asset_id` / `hero_asset_id` on `brands`, `image_asset_id` on `categories` referencing `storefront_media_assets(id)`.
   - Add `product_id uuid REFERENCES products(id)` to `storefront_collection_products` and backfill from `product_slug`.
   - Add `display_order`, `is_featured` to `categories`.
   - Deprecate unused duplicate `collections` / `collection_products` tables.
2. **Seed Initial CMS & Brand Records (Non-Destructive):**
   - Seed `alkota` into `brands` (`brand_kind = 'flagship'`).
   - Seed initial `cms_pages` (`home`, `bikes`) and `navigation_menus` (`header`, `footer`) from current working structure so storefront never renders blank during transition.

### Phase 3: Centralised Media CMS & Product CMS Completion
**Complexity:** Medium–High (2–3 days)
1. **Unify Media Upload & Usage Validation:**
   - Update `/api/admin/media/upload` to register every upload in `storefront_media_assets`.
   - Extend `findMediaAssetUsages()` to scan `product_media`, `brands`, `categories`, `cms_pages`, `storefront_collections`, and `seo_metadata`.
   - Build reusable `<MediaPickerModal />` component.
2. **Upgrade `ProductEditor.tsx` & `/api/admin/products/[id]`:**
   - Fix `PATCH /api/admin/products/[id]` to **upsert variants by `id`/`sku`** and deactivate removed variants (`is_active = false`) instead of deleting & recreating UUIDs.
   - Integrate `<MediaPickerModal />` into `ProductEditor` Media tab and `AdminBrandsManager`.
   - Add SEO metadata tab (`seo_metadata`) to `ProductEditor`.

### Phase 4: Homepage, Navigation & Category CMS
**Complexity:** High (3–4 days)
1. **Build `/admin/website/homepage` Editor:**
   - Full editor for `cms_pages` (`slug = 'home'`) and `storefront_merchandising_config`: Hero, Featured Categories, Featured Products, New Arrivals, Current Deals, Featured Brands, Editorial Banners, Newsletter block, visibility toggles, and draft/publish workflow.
2. **Build `/admin/website/navigation` & Upgrade `/admin/categories`:**
   - Menu editor for `navigation_menus` (`header`, `mega_menu`, `footer`).
   - Category editor with Media Picker, ordering, and SEO.

### Phase 5: Storefront Cutover & Static Mock Retirement
**Complexity:** Medium–High (2–3 days)
1. **Connect Storefront Components to Live DB:**
   - `PdpPage.jsx`: render `product.gallery` (no Unsplash), return `notFound()` on missing slug, display `product_relations`.
   - `HomePage.jsx` + `CinematicHero.jsx` + `NewsletterBanner.jsx`: render from `cms_pages` (`home`) & `storefront_merchandising_config`; wire newsletter form to `/api/inquiries`.
   - `PlpPage.jsx`: derive filter facets dynamically from live products/brands/categories.
   - `ExploreNavigation.tsx` & `MobileDrawer.jsx`: read from `navigation_menus`.
   - `BrandsPage.jsx`: read `description` & `logo` from `brands` table; publish genuine brands.
2. **Retire Static Demo Files & Legacy Vite Entrypoints:**
   - Remove runtime imports of `src/data/products.js`, `src/data/brands.js`, `src/data/promos.js`, `src/data/navigation.js`, `src/data/mega-menu.ts`, `src/data/bikes-editorial.ts`.
   - Replace the 31 demo products in Supabase with verified commercial SKUs, prices, stock, and Supabase Storage imagery via Admin CMS.
