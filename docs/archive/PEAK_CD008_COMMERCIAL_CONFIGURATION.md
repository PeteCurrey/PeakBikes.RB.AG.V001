# PEAK CD008 — Commercial Configuration
**Status:** Inactive Drafts — Awaiting CD007A Stripe Test-Mode Verification & Commercial Approval

## 1. Default Inactive Configuration (Migration `0021`)
| Component | Setting | Default Value | Status |
|---|---|---:|---|
| `membership_entitlements` | `member_product_pricing`, `enhanced_delivery`, `priority_support` | `is_feature_enabled = false` | Disabled |
| `member_pricing_rules` | Default 5% off, max £50, min net margin 15%, `allow_missing_cost = false` | `is_active = false` | Inactive Draft |
| `member_delivery_policies` | Standard £50 -> Plus £25 threshold, max subsidy £4.99, excludes `oversized`, `bike_freight`, `specialist` | `is_active = false` | Inactive Draft |
| `support_sla_config` | Free: 48h/120h; Plus: 12h/48h | `is_active = false` | Inactive Draft |

## 2. Activation Checklist
1. Complete CD007A Stripe test-mode configuration (`sk_test_...`, `pk_test_...`, `whsec_...`, and test `stripe_price_id` values on staging `membership_plans`).
2. Apply migration `202612210021_peak_club_plus_benefits.sql` to staging `eppddahwzrfeavsyxobz`.
3. Review commercial thresholds and margin floors in `/admin/peak-club`.
4. Enable individual entitlements and rules via `/admin/peak-club` (each change is audit-logged).
