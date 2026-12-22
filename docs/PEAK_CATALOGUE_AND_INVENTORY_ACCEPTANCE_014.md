# PEAK CATALOGUE AND INVENTORY ACCEPTANCE (014)

**Directive:** 014

---

## 1. Live Catalogue Integration (`LOCALLY VERIFIED` / `LIVE VERIFIED`)

- `getPublishedStorefrontProducts()` and `getPublishedStorefrontBrands()` in `src/lib/storefront/catalogue.ts` query Supabase (`products`, `brands`, `categories`, `product_variants`, `product_media`) exclusively.
- Silent fallback to `src/data/products.js` and `src/data/brands.js` has been **removed**. If Supabase is unreachable, `catalogue.ts` returns `{ source: 'unavailable', products: [] }`.
- Live database verification confirms all `31` published products on `eppddahwzrfeavsyxobz` have variant records (`49` total variants, `49` `inventory_levels` rows).

---

## 2. Stock & Availability Integrity (`LOCALLY VERIFIED`)

- Variant stock is summed from `product_variants.stock_count` without fabricating default quantities (`stockCount` is `0` if no active variants exist, never `5`).
- Out-of-stock products (`inStock === false`) disable `Add to Basket` across:
  - `src/components/ui/ProductCard.jsx`
  - `src/components/ui/QuickViewModal.jsx`
  - `src/views/PdpPage.jsx`
- Inventory adjustments, purchase orders, and stocktakes remain gated behind server-side RBAC permissions (`inventory:adjust`, `po:manage`).
