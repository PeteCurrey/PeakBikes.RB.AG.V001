# Peak Bikes — Database Schema Verification 002C

**Document ID:** `PEAK_DATABASE_SCHEMA_VERIFICATION_002C`  
**Target Staging Project:** `eppddahwzrfeavsyxobz`

---

## 1. `SECURITY DEFINER` & `search_path` Verification (`pg_proc`)
- `public.current_customer_id()`: `prosecdef = true`, `proconfig = ["search_path=\"\""]`, `EXECUTE` revoked from `public, anon`, granted to `authenticated, service_role`.
- `admin_has_permission`, `is_verified_admin`, `admin_requires_mfa`, `adjust_inventory_stock`, `cancel_purchase_order`, `claim_pending_automations`, `confirm_discount_redemption`, `link_unverified_enquiry_customer`, `process_scheduled_cms_publications`, `release_discount_reservation`, `release_expired_order_reservations`, `release_variant_stock`, `reserve_discount_atomic`, `reserve_order_stock`, `reserve_variant_stock`, `upsert_verified_customer`: all have hardened `search_path=""`.
- *(Note: Legacy 5-arg overloads `release_variant_stock` / `reserve_variant_stock` from `0004` and `upsert_customer_safe` from `0007` still exist in `pg_proc` with `search_path=public`; all mutating RPCs are restricted to `service_role` only.)*

## 2. Column-Level Privilege Verification (`information_schema.column_privileges`)
- `product_variants.cost_price_gbp`: **0 `SELECT` privileges** for `anon` or `authenticated`.
- `order_items.unit_cost_gbp`: **0 `SELECT` privileges** for `anon` or `authenticated`.
- Live PostgREST `anon` and `authenticated` queries to `cost_price_gbp` / `unit_cost_gbp` return Postgres permission errors (`42501`), while `anon` retail queries (`id, sku, price_gbp`) succeed (`1` row).
