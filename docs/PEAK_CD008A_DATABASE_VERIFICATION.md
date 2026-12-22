# PEAK CD008A — Database Verification
**Target:** Supabase Staging `eppddahwzrfeavsyxobz`

## 1. Entitlement & Schema Verification
- `ENTITLEMENT_KEYS` in `src/lib/customer/entitlement-rules.ts` includes `peak_club_plus`, `member_product_pricing`, `enhanced_delivery`, and `priority_support`, matching the rows in `public.membership_entitlements`.
- `member_pricing_rules`, `member_delivery_policies`, `support_sla_config`, and `member_benefit_usages` all exist on staging with their expected defaults (`is_active = false`, `is_feature_enabled = false`).
- `support_tickets` accepts and returns `membership_tier`, `is_priority_club`, `sla_target_hours` (`48` for `free`), `first_responded_at`, `resolved_at`, and `sla_met` (verified with staging test ticket `SUP-008A-TEST`, subsequently cleaned up).

## 2. Commercial Safety State on Staging
- `membership_entitlements`: `member_product_pricing = false`, `enhanced_delivery = false`, `priority_support = false`, `ai_pit_crew = false`.
- `membership_plans`: `is_public = false`, `stripe_price_id = null`.
- `member_pricing_rules`: `is_active = false`.
- `member_delivery_policies`: `is_active = false`.
- `support_sla_config`: `is_active = false`.
