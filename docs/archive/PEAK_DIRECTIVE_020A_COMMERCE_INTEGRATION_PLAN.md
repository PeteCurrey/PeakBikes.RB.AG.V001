# PEAK DIRECTIVE 020A — COMMERCE & STOREFRONT INTEGRATION PLAN

**Project:** Peak Bikes  
**Directive:** 020A  
**Date:** 2026-12-22  

---

## 1. Storefront Route-to-Database Mapping

| Storefront Route | Current Data Source | Target Authoritative Source | Required Changes |
| :--- | :--- | :--- | :--- |
| `/` (`HomePage.jsx`) | `StorefrontCatalogueContext` (products) + hardcoded `SHOPPING_CATEGORIES`, `CinematicHero`, `EditorialBannerSection`, `NewsletterBanner`, `alkotaBrand` | `cms_pages` (`slug = 'home'`), `storefront_merchandising_config`, `categories`, `brands`, `products` | Hydrate homepage sections from `getPublishedMerchandisingPage('home')` + `storefront_merchandising_config`; wire `NewsletterBanner` to `POST /api/inquiries` (or newsletter endpoint). |
| `/bikes` (`BikesLandingView.tsx`) | `cms_pages` (`bikes`) + `src/data/bikes-editorial.ts` fallback | `cms_pages` (`slug = 'bikes'`), `categories`, `products`, `brands` | Migrate `bikes-editorial.ts` content into `cms_pages` and remove static import. |
| `/bikes/[subcat]` (`CategoryLandingView.tsx` / `PlpPage.jsx`) | `src/data/bikes-editorial.ts` + `cms_pages` (`bikes-{subcat}`) | `cms_pages` (`bikes-{subcat}`), `categories`, `products`, `seo_metadata` | Remove `BIKE_CATEGORIES` & `SUBCAT_SEO` static constants; derive PLP filter facets dynamically from live products/brands/categories. |
| `/bikes/all`, `/components`, `/clothing`, `/helmets`, `/accessories`, `/sale` | `StorefrontCatalogueContext` + hardcoded filter arrays in `PlpPage.jsx` | `products`, `categories`, `brands` | Replace hardcoded `categoryOptions`, `brandOptions`, `wheelSizeOptions`, `travelOptions` with values computed from live catalogue. |
| `/products/[slug]` (`PdpPage.jsx`) | `StorefrontCatalogueContext` + **3 hardcoded Unsplash gallery images** + `products[0]` fallback | `products`, `product_variants`, `product_media`, `product_relations`, `product_reviews`, `inventory_levels` | Use `product.gallery` (no Unsplash); return 404/not-found when `slug` is missing; pass **selected `variantId`** to `addToCart()`; display live variant stock & `product_relations`. |
| `/brands`, `/brands/[slug]` | `brands` table (currently 0 published) + hardcoded `brandDescriptions` + hardcoded `ecosystem.ts` (`alkota`) | `brands`, `brand_featured_products`, `brand_relations`, `cms_pages` | Publish curated brands in DB with `logo_url`; migrate `brandDescriptions` into `brands.description`; seed `alkota` into `brands`. |
| `/builder` (`UnifiedBikeBuilder.tsx`) & `/api/chat` | `StorefrontCatalogueContext` / `getPublishedStorefrontProducts()` + `ai_compatibility_rules` | Same live catalogue (`products`, `product_variants`, `ai_compatibility_rules`) | Pass `variantId` when adding builder items to cart; verify zero static fallbacks. |
| `/checkout` (`EmbeddedCheckoutClient.tsx`) | `CartContext` (`pb_cart`) -> `POST /api/checkout` | `CartContext` (with `variantId`) -> `POST /api/checkout` -> Stripe | Fix `CartContext` to store `variantId` & `sku`; fix Stripe key gating for live vs test mode. |

---

## 2. Commercial Transaction & Stripe Audit

| Stage | Current Implementation | Audit Status | Critical Gap / Blocker |
| :--- | :--- | :--- | :--- |
| **1. Basket (`CartContext.jsx`)** | `addToCart(product, quantity, size)` stores `{ product, quantity, size }` | **BROKEN** | Does **not** store `variantId` or `sku`. `EmbeddedCheckoutClient.tsx` filters `i.variantId || i.product?.variantId`, producing `[]` for every storefront item and blocking checkout. |
| **2. Checkout Init (`POST /api/checkout`)** | Validates `variantId` against `product_variants` + `products.status = 'published'`, computes server-side GBP prices, Peak Club Plus benefits, VAT (`tax_classes`), shipping (`shipping_methods`), atomic stock reservation (`reserve_order_stock`), atomic discount reservation (`reserve_discount_atomic`), and creates `orders` + `order_items`. | **STRONG (DB)** / **BLOCKED (Stripe)** | Calls `isStripeTestModeConfigured()` on line 447. In production (`VERCEL_ENV === 'production'`), `isStripeTestModeConfigured()` returns `false`, so **no Stripe Checkout Session is created in production**! |
| **3. Client Stripe (`EmbeddedCheckoutClient.tsx`)** | `pk.startsWith('pk_test_') ? loadStripe(pk) : null` | **BLOCKED (Prod)** | Explicitly rejects `pk_live_` keys! Production payments cannot mount `<EmbeddedCheckout />`. |
| **4. Session Verify (`GET /api/checkout/session`)** | Retrieves Stripe session & order status | **BLOCKED (Prod)** | Also gated by `isStripeTestModeConfigured()`. |
| **5. Webhook (`POST /api/webhooks/payments`)** | Verifies `stripe-signature` HMAC, claims lease in `webhook_events`, verifies `payment_intent_id` & `amountGbp`, records `order_payments`, confirms order + discount redemption, handles delayed payment after expiry, refunds, disputes, and stock release. | **PRODUCTION-GRADE** | Requires live `STRIPE_WEBHOOK_SECRET` configured in Vercel production env and cron `/api/internal/reservations/expire` scheduled. |
| **6. Stock Sync** | `reserve_order_stock` updates `inventory_levels.available_to_sell` & `reserved` | **GAP** | `getPublishedStorefrontProducts()` reads `product_variants.stock_count`, not `inventory_levels.available_to_sell`. Must read `inventory_levels` or sync via trigger so storefront reflects real-time reservations. |

---

## 3. Security & RBAC Checklist

1. **Remove Unconfigured Admin Bypass:** In [`src/app/(admin)/admin/(protected)/layout.tsx`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/(admin)/admin/%28protected%29/layout.tsx#L32-L49), remove the `Setup Mode` owner fallback when `VERCEL_ENV === 'production'` or `NODE_ENV === 'production'` — fail closed to `/admin/login`.
2. **Enquiries API Hardening:** In [`src/app/api/inquiries/route.ts`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/app/api/inquiries/route.ts#L37), do not fall back to `NEXT_PUBLIC_SUPABASE_ANON_KEY` for server-side deduplication/writes; use `createSupabaseServiceClient()` explicitly.
3. **Preserve RBAC Roles:** Keep `owner`, `store_manager`, `inventory_manager`, `order_fulfilment` permissions (`products:write`, `products:publish`, `products:cost_read`, `products:cost_write`, `cms:write`, `cms:publish`, `media:manage`, `merchandising:manage`) enforced on every API route and logged via `recordAuditLog()`.
