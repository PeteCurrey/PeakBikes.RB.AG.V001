# PEAK CD008 — Database Changes
**Migration File:** `supabase/migrations/202612210021_peak_club_plus_benefits.sql`  
**Deployment Status:** Staged locally and added to `supabase/apply_all.sql` and `supabase/migrations/README.md`. **Not yet applied to staging (`eppddahwzrfeavsyxobz`)** — requires owner execution in Supabase Dashboard SQL Editor or once `supabase_mcp` auth is completed.

## Schema Additions
1. **`membership_entitlements` (Seeded, `is_feature_enabled = false`)**
   - `member_product_pricing`
   - `enhanced_delivery`
   - `priority_support`
2. **`member_pricing_rules`**
   - Scope (`all`, `product`, `category`, `brand`), `target_ids`, exclusions (`excluded_product_ids`, `excluded_category_ids`, `excluded_brand_ids`), `discount_type` (`percentage`, `fixed_gbp`), `discount_value`, `max_discount_gbp`, `min_margin_pct` (default `15.00`), `allow_missing_cost` (default `false`), `starts_at`, `ends_at`, `is_active` (default `false`).
3. **`member_delivery_policies`**
   - `standard_free_threshold_gbp` (`50.00`), `plus_free_threshold_gbp` (`25.00`), `base_shipping_gbp` (`4.99`), `max_subsidy_gbp` (`4.99`), `eligible_shipping_methods`, `excluded_shipping_classes` (`oversized`, `bike_freight`, `specialist`), `excluded_product_ids`, `excluded_category_ids`, `excluded_postcodes`, `is_active` (default `false`).
4. **`support_tickets` Extensions & `support_sla_config`**
   - Added `membership_tier`, `is_priority_club`, `first_responded_at`, `resolved_at`, `sla_target_hours`, `sla_met`.
   - Added `support_sla_config` (`free`: 48h/120h; `plus`: 12h/48h; `is_active = false`).
5. **`member_benefit_usages`**
   - Tracks `customer_id`, `subscription_id`, `order_id`, `ticket_id`, `benefit_key`, `discount_gbp`, `shipping_subsidy_gbp`, `metadata`.
   - RLS enabled: admins read via `customers:read` / `analytics:read`; customers read only where `customer_id = public.current_customer_id()`.
