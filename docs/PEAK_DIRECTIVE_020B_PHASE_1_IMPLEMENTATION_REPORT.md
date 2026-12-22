# PEAK DIRECTIVE 020B — PHASE 1 IMPLEMENTATION REPORT

**Project:** Peak Bikes  
**Directive:** 020B  
**Date:** 2026-12-22  

---

## 1. Files Modified & Created

### Created
- [`src/lib/storefront/cart-utils.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/lib/storefront/cart-utils.ts) — Shared `resolveProductVariant()` helper for resolving `variantId`, `sku`, `variantTitle`, and display price.
- [`src/lib/admin/variant-sync.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/lib/admin/variant-sync.ts) — Identity-preserving `planVariantSync()` helper for product variant updates.
- [`src/lib/admin/__tests__/directive-020b-phase1.test.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/lib/admin/__tests__/directive-020b-phase1.test.ts) — Regression tests for Phase 1 fixes.
- [`supabase/migrations/202612220020b_media_merchandising_relationships.sql`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/supabase/migrations/202612220020b_media_merchandising_relationships.sql) — Phase 2 migration SQL (not applied).
- [`docs/PEAK_DIRECTIVE_020B_PHASE_2_MIGRATION_REVIEW.md`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/docs/PEAK_DIRECTIVE_020B_PHASE_2_MIGRATION_REVIEW.md) — Phase 2 migration review.

### Modified
- [`src/context/CartContext.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/context/CartContext.jsx)
- [`src/components/cart/CartDrawer.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/components/cart/CartDrawer.jsx)
- [`src/components/checkout/EmbeddedCheckoutClient.tsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/components/checkout/EmbeddedCheckoutClient.tsx)
- [`src/views/PdpPage.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/views/PdpPage.jsx)
- [`src/components/ui/QuickViewModal.jsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/components/ui/QuickViewModal.jsx)
- [`src/components/builder/UnifiedBikeBuilder.tsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/components/builder/UnifiedBikeBuilder.tsx)
- [`src/app/api/admin/products/[id]/route.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/admin/products/%5Bid%5D/route.ts)
- [`src/components/admin/ProductEditor.tsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/components/admin/ProductEditor.tsx)
- [`src/lib/storefront/catalogue.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/lib/storefront/catalogue.ts)
- [`src/lib/payments/stripe-client.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/lib/payments/stripe-client.ts)
- [`src/app/api/checkout/route.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/checkout/route.ts)
- [`src/app/api/checkout/session/route.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/checkout/session/route.ts)
- [`src/app/(admin)/admin/(protected)/layout.tsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/%28admin%29/admin/%28protected%29/layout.tsx)
- [`src/app/api/inquiries/route.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/inquiries/route.ts)

---

## 2. Issues Resolved

1. **Cart-to-Checkout Handoff:** `CartContext.jsx` now stores `productId`, `variantId`, `sku`, `variantTitle`, `price` (display only), and `quantity` on every item, normalises legacy `localStorage` items on hydration, and is wired from `PdpPage.jsx`, `QuickViewModal.jsx`, `ProductCard.jsx`, `EditorialProductShowcase.tsx`, and `UnifiedBikeBuilder.tsx`. `EmbeddedCheckoutClient.tsx` sends `variantId` and `qty` to `/api/checkout`, where prices and stock are independently validated from Supabase.
2. **Variant UUID Preservation:** `PATCH /api/admin/products/[id]` now uses `planVariantSync()` to update existing variants in place (preserving UUIDs and `inventory_levels`), insert genuinely new variants (and initialise `inventory_levels` at the default location), and soft-deactivate removed variants (`is_active = false`). `ProductEditor.tsx` now preserves `v.id` on load.
3. **Inventory Source of Truth:** `getPublishedStorefrontProducts()` now joins `inventory_levels ( available_to_sell, on_hand, reserved )` and computes variant and product availability from `inventory_levels.available_to_sell` instead of `product_variants.stock_count`.
4. **Stripe Test & Live Configuration:** Added `isStripeCheckoutConfigured()` and `isValidStripePublishableKeyForMode()` in `stripe-client.ts`, wired into `/api/checkout`, `/api/checkout/session`, and `EmbeddedCheckoutClient.tsx`. Test and live modes are validated independently without key mixing, and live mode remains gated behind explicit `STRIPE_LIVE_PAYMENTS_ENABLED=true`.
5. **Admin Fail-Closed Auth:** `src/app/(admin)/admin/(protected)/layout.tsx` no longer grants `owner` permissions when `ctx.status === 'unconfigured'`. It redirects to `/admin/login?error=unconfigured` in production and defaults to zero permissions if explicit local dev preview (`ALLOW_DEV_ADMIN_PREVIEW=true`) is enabled.
6. **Inquiry API Security:** `src/app/api/inquiries/route.ts` removed the `NEXT_PUBLIC_SUPABASE_ANON_KEY` fallback and uses `createSupabaseServiceClient()`, failing safely with HTTP `503` if unconfigured.

---

## 3. Database Changes Made

**None.** No migrations or data modifications were applied to the live Supabase database.

---

## 4. Tests & Build Executed

| Check | Command | Result |
| :--- | :--- | :--- |
| **Unit & Regression Suite** | `node --experimental-strip-types --test src/lib/admin/__tests__/*.test.ts` | **117 passed, 0 failed** (114 existing + 3 new Phase 1 tests) |
| **TypeScript Validation** | `npx tsc --noEmit` | **Passed** (0 errors) |
| **Next.js Production Build** | `npx next build --webpack` | **Passed** (compiled cleanly; 108 static/dynamic routes) |

*(Note: Default `next build` with Turbopack failed in this environment due to local loopback TCP `EPERM 127.0.0.1` worker restriction; `next build --webpack` verified the full production compilation and TypeScript pass.)*

---

## 5. Verification Summaries

- **Stripe Configuration Status:** Test mode (`sk_test_`/`pk_test_`) and Live mode (`sk_live_`/`pk_live_`) are validated independently by `validateStripeEnvironment()` and `isValidStripePublishableKeyForMode()`. Live payments remain disabled until `STRIPE_LIVE_PAYMENTS_ENABLED=true` is explicitly set after live acceptance verification.
- **Cart-to-Checkout Verification:** Verified via `resolveProductVariant()` unit tests and end-to-end TypeScript/build checks across `CartContext`, `UnifiedBikeBuilder`, `PdpPage`, `QuickViewModal`, `CartDrawer`, and `EmbeddedCheckoutClient`.
- **Variant Identity Preservation:** Verified via `planVariantSync()` unit tests confirming existing UUIDs and `cost_price_gbp` are preserved and removed variants are soft-deactivated rather than deleted.
- **Inventory Consistency:** Verified `getPublishedStorefrontProducts()` reads `inventory_levels.available_to_sell` and `/api/checkout` reserves stock atomically via `reserve_order_stock()`.
- **Admin Security:** Verified fail-closed redirect to `/admin/login?error=unconfigured` and removal of `NEXT_PUBLIC_SUPABASE_ANON_KEY` fallback in `/api/inquiries`.

---

## 6. Remaining Blockers (For Phases 2–5)

1. Phase 2 migration (`202612220020b_media_merchandising_relationships.sql`) awaits owner approval before execution.
2. Live Supabase catalogue still contains 31 demo records with Unsplash URLs and 0 published brands/CMS pages (addressed in Phases 3–5).
3. Live Stripe checkout requires `STRIPE_LIVE_PAYMENTS_ENABLED=true` plus live keys (`sk_live_`, `pk_live_`, `STRIPE_WEBHOOK_SECRET`) in Vercel production environment after full live acceptance testing.
