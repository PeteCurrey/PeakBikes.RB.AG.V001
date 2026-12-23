# PEAK MOCK DATA REGISTER (014)

**Directive:** 014  
**Classification:** Repository-Wide Mock & Static Data Audit

---

## 1. Mock Data Register

| Location | Original Behaviour | Classification | Status |
|---|---|---|---|
| `src/context/CartContext.jsx` | Imported `src/data/products.js` and seeded `cartItems` / `wishlist` with `products[0]` for new visitors. | **Removed from live application** | Fixed (`[]` default) |
| `src/lib/storefront/catalogue.ts` | Imported `src/data/products.js` & `src/data/brands.js` as silent `static_fallback`; invented `stockCount = 5` if no variants. | **Removed from live application** | Fixed (`source: 'unavailable'`, `[]`) |
| `src/views/PdpPage.jsx` | Hardcoded `24 Verified Rider Reviews`, `4.9/5`, fake buyer cards (`Callum R.`, `Mark W.`), and hardcoded `2h 45m` countdown. | **Removed from live application** | Fixed (live `reviewsCount` or honest empty state) |
| `src/components/ui/QuickViewModal.jsx` | Hardcoded 5-star `(4.9/5)` rating on every product. | **Removed from live application** | Fixed (renders only if `reviewsCount > 0`) |
| `src/data/products.js`, `src/data/brands.js` | Static seed/fixture files (`31` products, `13` brands). | **Retained exclusively in automated tests / seeding** | No longer imported anywhere in live `src/` runtime (`LOCALLY VERIFIED`) |
| `tests/unit/ai-assistant.test.mjs` | Imports `src/data/products.js` for isolated unit test fixtures. | **Retained exclusively in automated tests** | Isolated to `tests/` |
| `src/data/bikes-editorial.ts`, `src/data/mega-menu.ts`, `src/data/navigation.js`, `src/data/promos.js` | Editorial copy, category definitions, navigation structure, and promo lockups. | **Legitimate static configuration or content** | Verified (note: `bikes-editorial.ts` references generic category guidance) |
| `src/app/(admin)/admin/(protected)/page.tsx` | Queries live `products`, `brands`, `inquiries`, `audit_logs` counts; zero synthetic metrics. | **Live database-backed** | Verified (`LIVE VERIFIED` schema) |
| `src/app/(admin)/admin/(protected)/analytics/sales/page.tsx` | Computes financials strictly from `orders`, `order_items`, `order_refunds`. | **Live database-backed** | Verified |
