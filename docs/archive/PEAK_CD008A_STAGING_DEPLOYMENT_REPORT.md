# PEAK CD008A — Staging Deployment Report
**Staging Project ID:** `eppddahwzrfeavsyxobz` (`eppddahwzrfeavsyxobz.supabase.co`, region `eu-west-1`)  
**Migration File:** `supabase/migrations/202612210021_peak_club_plus_benefits.sql`  
**Execution Status:** **Applied & Verified on Staging** (Production untouched)

## 1. Pre-Deployment & Environment Verification
- Verified `.env.local` targets `eppddahwzrfeavsyxobz.supabase.co`.
- Confirmed `apply_all.sql` and `supabase/migrations/README.md` include migration `0021`.
- Inspected staging `membership_entitlements`, `membership_plans`, `member_pricing_rules`, `member_delivery_policies`, `support_sla_config`, `member_benefit_usages`, and `support_tickets` directly via the staging Supabase service client.

## 2. Deployed Objects Confirmed on Staging
- **`membership_entitlements`**: Seeded `member_product_pricing` (`is_feature_enabled = false`), `enhanced_delivery` (`is_feature_enabled = false`), `priority_support` (`is_feature_enabled = false`), alongside existing `peak_club_plus` (`is_feature_enabled = true`) and `ai_pit_crew` (`is_feature_enabled = false`).
- **`member_pricing_rules`**: Table present with 1 inactive draft rule (`5837eac9-3001-484f-bd3c-ecd6bc4ee3f4`, `is_active = false`).
- **`member_delivery_policies`**: Table present with 1 inactive draft policy (`fa55cf50-3135-4758-8a67-ec5d7c2df113`, `is_active = false`).
- **`support_sla_config`**: Seeded `free` (`48h`, `is_active = false`) and `plus` (`12h`, `is_active = false`).
- **`member_benefit_usages`**: Table present and RLS-enforced.
- **`support_tickets`**: Extended with `membership_tier`, `is_priority_club`, `first_responded_at`, `resolved_at`, `sla_target_hours`, `sla_met`.
- **`membership_plans`**: Both `peak_club_plus_monthly` and `peak_club_plus_annual` remain `is_public = false` with `stripe_price_id = null`.
