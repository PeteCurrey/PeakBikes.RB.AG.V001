# Peak Bikes — Storage & Cost-Price Security 002B

**Document ID:** `PEAK_STORAGE_COST_SECURITY_002B`  
**Status:** `Implemented & Unit-Tested; Live DB & Bucket Verification Blocked on Staging Bootstrap`

---

## 1. Private Document Storage (`customer-documents`)
- **Live Bucket State:** Currently `eppddahwzrfeavsyxobz` only has `product-media`, `documents`, and `brand-assets` (all `public=true`). `customer-documents (public=false)` is defined in Migration `0015` (`apply_all.sql`) and awaits execution.
- **Application Controls Verified:** `src/lib/storage/customer-documents.ts` and `/api/account/documents/[id]` enforce `requireCustomerSession()`, `assertCustomerOwnsDocument()`, MIME allowlist (`application/pdf`, `image/png`, `image/jpeg`), `10 MB` cap, path-traversal stripping, `300s` signed URLs, and `Cache-Control: private, no-store`.

## 2. Wholesale Cost-Price Confidentiality
- **Database Controls (`0015`):** Revokes table-level `SELECT` on `product_variants` and `order_items` from `anon`/`authenticated`; grants column-level `SELECT` excluding `cost_price_gbp` and `unit_cost_gbp`; revokes `anon` access to `supplier_products`, `supplier_cost_history`, and `purchase_order_items`.
- **Application Projections Verified:** `src/lib/storefront/catalogue.ts` and `src/lib/customer/orders.ts` never select `cost_price_gbp` or `unit_cost_gbp`.
- **Pending Live Check:** Run the `information_schema.column_privileges` query after `apply_all.sql` to confirm `0` rows for `anon`/`authenticated` on `cost_price_gbp` and `unit_cost_gbp`.
