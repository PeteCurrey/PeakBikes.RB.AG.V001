# Peak Bikes — Wholesale Cost-Price Security 001A

**Document ID:** `PEAK_COST_PRICE_SECURITY_001A`  
**Migration:** `supabase/migrations/202612210014_security_remediation_001a.sql` (Part A)

---

## 1. Exposure Analysis
1. **`product_variants.cost_price_gbp`:** Migration `0003` enabled `"Public read active variants"` (`for select using (is_active = true ...)`). In Postgres, RLS restricts *rows*, not *columns*, so `anon` and `authenticated` PostgREST queries could select `cost_price_gbp` directly.
2. **`order_items.unit_cost_gbp`:** Migration `0005` currently restricts `order_items` to `admin_has_permission('orders:read')`, which blocked `anon` today, **but** adding customer `SELECT` RLS in Directive 002 would have exposed `unit_cost_gbp` (COGS) to customers unless column-level privileges were restricted first.
3. **Supplier & PO Cost Tables (`supplier_products`, `supplier_cost_history`, `purchase_order_items`):** Protected by admin RLS, reinforced with `REVOKE ALL ... FROM anon`.

## 2. Implemented Column-Level Privilege Architecture
Migration `0014` applies the narrowest PostgreSQL column-level privileges:
- `REVOKE SELECT ON public.product_variants FROM anon, authenticated;` followed by `GRANT SELECT (id, product_id, sku, barcode_gtin, title, option_values, price_gbp, compare_at_gbp, weight_grams, shipping_class, stock_count, is_active, sort_order, created_at, updated_at) ON public.product_variants TO anon, authenticated;`
- `REVOKE SELECT ON public.order_items FROM anon, authenticated;` followed by `GRANT SELECT (id, order_id, product_id, variant_id, location_id, product_name, variant_title, sku, unit_price_gbp, tax_rate, vat_amount_gbp, discount_amount_gbp, line_total_gbp, qty_ordered, qty_fulfilled, qty_returned) ON public.order_items TO authenticated;`

### Why Storefront & Admin Continue Working Unchanged
- **Storefront (`src/lib/storefront/catalogue.ts`):** Only selects `id, sku, title, price_gbp, compare_at_gbp, stock_count, option_values, is_active` on `product_variants` — never `cost_price_gbp`.
- **Checkout (`src/app/api/checkout/route.ts`):** Uses `createSupabaseServiceClient()` (`service_role`), which retains full column access to snapshot `unit_cost_gbp` at purchase time.
- **Admin APIs (`/api/admin/products`, `/api/admin/orders`, `/api/admin/inventory`, `/api/admin/analytics/sales`):** Use `requireAdminSession()` + `createSupabaseServiceClient()` (`service_role`) and enforce `hasPermission(profile.permissions, 'products:cost_read')` server-side before returning cost fields.

## 3. Verification Status
- **Code & RBAC Unit Tests:** Verified `catalogue.ts` projections and `SYSTEM_ROLES` `products:cost_read` redaction rules (`security-001a.test.ts` Test 9).
- **Live DB Verification:** Blocked until migrations `0001`–`0014` are applied to the target Supabase project (currently `public.product_variants` and `public.order_items` do not exist in the target DB schema cache).
