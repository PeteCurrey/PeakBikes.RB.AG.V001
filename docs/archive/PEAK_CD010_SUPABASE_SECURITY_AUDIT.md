# PEAK CD010 — Supabase Security Audit
**Staging Project Audited:** `eppddahwzrfeavsyxobz` (`eu-west-1`)  
**Production Project:** Untouched; read-only policy/migration review

## 1. RLS, Column Privileges & Customer Isolation Verified on Staging
- **`product_variants.cost_price_gbp` & `order_items.unit_cost_gbp`:** Blocked for `anon` and `authenticated` roles (`permission denied for table product_variants`). Admin APIs filter `unit_cost_gbp` by `products:cost_read`.
- **`member_pricing_rules` & `member_delivery_policies` & `support_sla_config`:** RLS enabled; `anon` and `authenticated` customers receive `0` rows; admin access gated by `marketing:read` / `settings:read` / `leads:read`.
- **`member_benefit_usages`:** RLS enabled; customers can only `SELECT` rows where `customer_id = public.current_customer_id()`. Cross-customer reads, inserts, and updates are blocked.
- **`membership_plans` & `membership_entitlements`:** Paid plans remain `is_public = false`, `stripe_price_id = null`; paid benefit entitlements remain `is_feature_enabled = false`.
- **Migrations & Functions:** Migrations `0000`–`0021` are version-controlled, `SECURITY DEFINER` helpers (`current_customer_id`, `admin_has_permission`, `reserve_order_stock`, `release_variant_stock`, `reserve_discount_atomic`) use fixed `SET search_path = ''`.

## 2. Production Audit Notes
- Production database was **not** modified. Before any future production deployment, confirm migrations `0000`–`0021` are applied in sequence and `membership_plans.is_public` / benefit flags remain `false` until explicit commercial sign-off.
