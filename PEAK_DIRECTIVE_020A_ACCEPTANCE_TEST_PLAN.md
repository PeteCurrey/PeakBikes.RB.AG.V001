# PEAK DIRECTIVE 020A — ACCEPTANCE TEST PLAN

**Project:** Peak Bikes  
**Directive:** 020A  
**Date:** 2026-12-22  

---

## 1. Catalogue & Product CMS Acceptance Criteria

| ID | Test Case | Expected Result |
| :--- | :--- | :--- |
| **CAT-01** | Create new product in `/admin/products` with 2 size variants, specs, SEO metadata, and 3 images uploaded via Media Picker. | Product, variants, `product_media`, `storefront_media_assets`, `inventory_levels`, and `seo_metadata` rows created in Supabase; audit log recorded. |
| **CAT-02** | Edit existing product price & add a 3rd variant; save via `PATCH /api/admin/products/[id]`. | Existing variant UUIDs and `inventory_levels` rows are **preserved**; new variant gets `inventory_levels` row; audit log records `product.price_updated`. |
| **CAT-03** | Publish/archive product as `inventory_manager` vs `store_manager`/`owner`. | `inventory_manager` receives `403 Missing permission: products:publish`; `store_manager`/`owner` succeeds and storefront updates immediately without redeploy. |

## 2. Media CMS Acceptance Criteria

| ID | Test Case | Expected Result |
| :--- | :--- | :--- |
| **MED-01** | Upload image in `ProductEditor` or `AdminBrandsManager`. | File stored in Supabase Storage (`product-media` or `brand-assets`) AND registered in `storefront_media_assets` with alt text and category. |
| **MED-02** | Attempt to delete an asset in `/admin/merchandising/media` that is assigned to a product, brand, category, or homepage block. | `DELETE` returns `409 Conflict` listing all referencing entities; file is NOT deleted from Storage. |
| **MED-03** | Unassign asset from all entities, then delete. | Asset removed from `storefront_media_assets` and Supabase Storage; audit log recorded. |

## 3. Homepage, Brands & Navigation CMS Acceptance Criteria

| ID | Test Case | Expected Result |
| :--- | :--- | :--- |
| **CMS-01** | Update homepage hero headline, featured categories, and featured products in `/admin/website/homepage` as draft. | Live storefront `/` continues showing previously published version; preview URL shows draft. |
| **CMS-02** | Publish homepage changes. | Live storefront `/` reflects new hero, categories, and featured products immediately on refresh with zero Vercel deployment. |
| **CMS-03** | Publish a brand with logo uploaded to `brand-assets` in `/admin/brands`. | Brand appears in `BrandBar` and `/brands` with its uploaded logo; `/brands/[slug]` renders live DB content and products. |
| **CMS-04** | Update navigation item in `/admin/website/navigation`. | Header, `ExploreNavigation`, and `MobileDrawer` reflect updated menu structure. |

## 4. Storefront & Commercial Checkout Acceptance Criteria

| ID | Test Case | Expected Result |
| :--- | :--- | :--- |
| **STR-01** | Visit `/products/non-existent-slug`. | Renders 404 Not Found state (never falls back to `products[0]`). |
| **STR-02** | Visit `/products/[valid-slug]`, select size `L`, click Add to Basket. | `pb_cart` stores `variantId` matching size `L`'s `product_variants.id` and `sku`. |
| **STR-03** | Submit `/checkout` with valid UK address & cart items. | `POST /api/checkout` reserves stock in `inventory_levels`, creates `orders` (`pending_payment`) + `order_items`, and returns Stripe `clientSecret`. |
| **STR-04** | Complete Stripe Embedded Checkout payment (Test mode in staging; Live mode in prod). | `POST /api/webhooks/payments` verifies HMAC signature, marks order `confirmed` + `paid`, records `order_payments`, and decrements/commits stock. |
| **STR-05** | Simulate DB unavailability on storefront. | Storefront displays graceful empty/error state; zero fabricated/mock products or Unsplash fallback images rendered. |

## 5. Security Acceptance Criteria

| ID | Test Case | Expected Result |
| :--- | :--- | :--- |
| **SEC-01** | Inspect client JS bundle for `SUPABASE_SERVICE_ROLE_KEY` or `sk_live_` / `sk_test_`. | Zero occurrences in client bundle. |
| **SEC-02** | Access `/admin` in production without authenticated MFA session. | Redirects to `/admin/login` (never enters `Setup Mode`). |
| **SEC-03** | Verify `/api/builder/builds` and `/api/chat` use live `products` & `ai_compatibility_rules`. | Recommendations and compatibility checks match live Supabase records only. |
