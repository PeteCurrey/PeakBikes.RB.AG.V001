# PEAK INVENTORY INTEGRATION — CD-012

## 1. Live Stock & Availability
- `seed-supabase.mjs` populated **49** `product_variants` and **49** `inventory_levels` rows linked to `main-warehouse` (`goods_received` initial movements recorded idempotently).
- `getPublishedStorefrontProducts()` computes `inStock` from `p.in_stock && totalStock > 0` across active variants.
- **AI & Builder Enforcement:**
  - `engine.ts` reports out-of-stock status accurately without inventing restock dates.
  - `UnifiedBikeBuilder.tsx` prevents out-of-stock items from being added to the basket.
