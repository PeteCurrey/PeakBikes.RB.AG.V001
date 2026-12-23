# CREATIVE DIRECTIVE 021 — CATALOGUE PURGE & PRODUCTION EMPTY-STATE REPORT

**Project:** Peak Bikes  
**Production URL:** `https://peak-bikes-rb-ag-v001.vercel.app/`  
**Deployment ID:** `peak-bikes-rb-ag-v001-4ti1in4dx-peter-currey-s-projects.vercel.app` (`81oV9NKpgngQdq5U9endBxBcQLd1`)  
**Commit:** `b85d948` (`main`)  
**Date:** 2026-12-22  

---

## 1. Root Causes of Mock Product Contamination

1. **Seeded Demo Catalogue in Supabase:** `scripts/seed-supabase.mjs` had bulk-inserted all 31 demo products from `src/data/products.js` (with 49 `product_variants`, 49 `inventory_levels`, 49 `inventory_movements`, and 31 `images.unsplash.com` `product_media` rows) into live Supabase as `status = 'published'`.
2. **Hardcoded Storefront Carousels & Fallbacks:** `HomePage.jsx` unconditionally rendered `Best Sellers`, `New Arrivals`, `Components & Riding Essentials`, and `Featured Bikes` sliders; `PdpPage.jsx` fell back to `products[0]` on unknown slugs and hardcoded 3 Unsplash gallery URLs; `SearchModal.jsx` hardcoded 8 demo `popularSearches` chips; `mega-menu.ts` featured `Peak Enduro Carbon Pro 29` and `50+ World-Class Brands` / `Authorised Dealer` / `Clearance` claims with Unsplash URLs.
3. **Unrelated Red Bull Component:** `src/components/ThreeDCanScroll.jsx` and `src/utils/canTextureGenerator.js` remained in the repository.

---

## 2. Database Purge & Retained Records

Verified zero genuine `orders`, `order_items`, `customer_quotes`, or `ai_bike_builds` existed before executing an atomic transaction against `eppddahwzrfeavsyxobz`:

- **Removed (Verified Demo Records):**
  - `products`: **31** demo rows (`image_url LIKE 'https://images.unsplash.com/%'`)
  - `product_variants`: **49** demo SKU rows (cascaded)
  - `product_media`: **31** Unsplash media rows (cascaded)
  - `inventory_levels`: **49** demo stock rows
  - `inventory_movements`: **49** demo ledger rows
- **Retained (Intact Infrastructure):**
  - `brands`: **19** (18 manufacturer brands + `alkota` in `draft`)
  - `categories`: **7**
  - `stock_locations`: **1** (`main-warehouse`)
  - All migrations, RLS policies, Stripe/order tables, and admin RBAC roles.
- **Unresolved / Ambiguous Records:** **0**.

---

## 3. Codebase Changes & Removed Fallbacks

- **Created:**
  - [`src/components/ui/EmptyCatalogueState.tsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/components/ui/EmptyCatalogueState.tsx) — Renders `"Explore the Collection"` and `"Our product collection is being prepared. Check back soon as we add our first bikes, components and riding essentials."`
  - [`src/lib/admin/__tests__/directive-021-empty-catalogue.test.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/lib/admin/__tests__/directive-021-empty-catalogue.test.ts)
- **Deleted:**
  - `src/components/ThreeDCanScroll.jsx`, `src/utils/canTextureGenerator.js`
- **Modified:**
  - [`src/data/products.js`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/data/products.js) — Emptied (`export const products = []`).
  - [`src/views/HomePage.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/views/HomePage.jsx) — Replaced `Best Sellers` and empty product sliders with `<EmptyCatalogueState />`; product sliders render only when published products exist.
  - [`src/views/PlpPage.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/views/PlpPage.jsx) & [`src/components/editorial/BikesLandingView.tsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/components/editorial/BikesLandingView.tsx) — Render `<EmptyCatalogueState />` when `products.length === 0`.
  - [`src/views/PdpPage.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/views/PdpPage.jsx) — Removed `products[0]` fallback and 3 hardcoded Unsplash URLs; uses `product.gallery` only and guards `addToCart` with `variantId`.
  - [`src/context/CartContext.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/context/CartContext.jsx) — Rejects `addToCart` calls without a valid `product.id` and `variantId`.
  - [`src/components/search/SearchModal.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/components/search/SearchModal.jsx) — Removed hardcoded demo `popularSearches`; shows empty-catalogue message when `products.length === 0`.
  - [`src/components/sections/NewsletterBanner.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/components/sections/NewsletterBanner.jsx) — Removed Unsplash background image.
  - [`src/data/mega-menu.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/data/mega-menu.ts), [`src/data/navigation.js`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/data/navigation.js), [`src/data/bikes-editorial.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/data/bikes-editorial.ts), [`src/data/promos.js`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/data/promos.js) — Removed `50+`, `Authorised Dealer`, `Limited Stock`, `Clearance`, `Peak Enduro Carbon Pro 29`, and all `images.unsplash.com` URLs.

---

## 4. Test, Build & Live Production Verification

| Check | Result |
| :--- | :--- |
| **Unit & Regression Suite** (`node --experimental-strip-types --test src/lib/admin/__tests__/*.test.ts`) | **123 passed, 0 failed** |
| **TypeScript** (`npx tsc --noEmit`) | **0 errors** |
| **Next.js Production Build** (`npx next build --webpack`) | **Passed** |
| **Live Production Route Audit** (`/`, `/bikes`, `/bikes/all`, `/components`, `/clothing`, `/helmets`, `/brands`, `/products/enduro-carbon-pro-29`, `/builder`, `/checkout`, `/services`, `/account/login`) | **All HTTP 200**, **0 forbidden hits** (`Peak Enduro Carbon Pro 29`, `Red Bull`, `images.unsplash.com`, `Best Sellers`, `500+ bikes`, `Authorised Dealer`) |
| **Live AI Chat (`/api/chat`)** | `recommendedProducts: 0` (does not fabricate purchasable products) |
| **Admin Publishing Flow** | `ProductsManager`, `ProductEditor`, `/api/admin/products`, and `/api/admin/products/[id]` remain intact; only `status = 'published'` products query into `getPublishedStorefrontProducts()`. |
