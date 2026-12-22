# PEAK FULL APPLICATION AUDIT (014)

**Directive:** 014  
**Classification:** Live Codebase & Infrastructure Audit

---

## 1. Summary of Findings & Remediations Executed

| Area | Finding | Action Taken | Evidence |
|---|---|---|---|
| Cart & Wishlist Initialization (`src/context/CartContext.jsx`) | Pre-populated every new visitor's basket and wishlist with `products[0]` from `src/data/products.js` ("Default starter item for demonstration"). | Removed `products.js` import; initialized `cartItems` and `wishlist` to `[]`. | `LOCALLY VERIFIED` |
| Storefront Catalogue (`src/lib/storefront/catalogue.ts`) | Silently fell back to `src/data/products.js` and `src/data/brands.js` when Supabase returned an error or empty set; fabricated `stockCount: 5` when variants were absent; hardcoded `'Order before 3pm for Next Day Delivery'`. | Removed `staticProducts` and `staticBrands` imports; returns `{ source: 'unavailable', products: [] }` on failure; computes `stockCount` strictly from variants (`0` if none); derives `leadTime` from actual `inStock` state. | `LOCALLY VERIFIED` |
| PDP Fake Reviews & Stock Guard (`src/views/PdpPage.jsx`) | Displayed hardcoded `(4.9/5)`, `|| 24 Verified Rider Reviews`, and two fabricated buyer review cards (`Callum R.`, `Mark W.`, `"Tredz-level customer service"`); `Add to Basket` did not disable on `!product.inStock`. | Removed fabricated reviews and `24` fallback; renders ratings only when `reviewsCount > 0`; shows honest empty state otherwise; disables `Add to Basket` when out of stock. | `LOCALLY VERIFIED` |
| QuickView & ProductCard (`src/components/ui/QuickViewModal.jsx`, `ProductCard.jsx`) | `QuickViewModal` showed hardcoded `(4.9/5)` stars; neither component disabled `Add to Basket` when `inStock === false`. | Removed hardcoded `(4.9/5)` from `QuickViewModal`; disabled `Add to Basket` with `Out of Stock` label on both components when `inStock === false`. | `LOCALLY VERIFIED` |
| Supabase Migrations (`0023`, `0024`) | `ai_assistant_events`, `ai_security_events`, `ai_research_cache`, `ai_prompt_versions`, `ai_bike_builds`, `ai_compatibility_rules`, and `ai_compatibility_events` already exist on `eppddahwzrfeavsyxobz`. | Verified live tables, row counts, and anon RLS enforcement via Supabase REST API. | `LIVE VERIFIED` |
| Checkout & VAT (`src/app/api/checkout/route.ts`, `/api/pricing/vat-permission`) | Server-side checkout calculates prices, VAT, shipping, and Peak Club Plus discounts strictly from Supabase; public users receive `canToggleVat: false`. | Verified implementation and unit tests (`114/114` passing). | `LOCALLY VERIFIED` |
