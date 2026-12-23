# Peak Bikes — Subscription Database Migration 0019

**Document ID:** `PEAK_SUBSCRIPTION_DATABASE_MIGRATION_0019`  
**File:** `supabase/migrations/202612210019_peak_club_plus_subscriptions.sql`  
**Staging Status:** **Applied & Verified Live on `eppddahwzrfeavsyxobz`** (via `supabase_mcp`)

- Extends `public.customers` with `stripe_customer_id` (unique partial index).
- Adds `membership_plans`, `customer_subscriptions`, `subscription_events`, and `membership_entitlements` with strict customer/admin RLS.
- Only `peak_club_plus` entitlement is flagged `is_feature_enabled = true`; downstream benefits (`ai_pit_crew`, `member_pricing`, `priority_support`, `reduced_free_shipping_threshold`, `partner_service_benefits`) remain `false` until their respective directives.
