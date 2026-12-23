# PEAK CD008A — RLS & Security Acceptance
**Target:** Supabase Staging `eppddahwzrfeavsyxobz`

## 1. Live Staging Role & Two-Customer Isolation Tests
Tested against staging `eppddahwzrfeavsyxobz` using `anon`, authenticated `cd008a-test-a@peakbikes.test` (Customer A), and authenticated `cd008a-test-b@peakbikes.test` (Customer B):

| Check | Result |
|---|---|
| `anon` read `member_pricing_rules` | `0` rows returned |
| `anon` read `member_delivery_policies` | `0` rows returned |
| `anon` read `support_sla_config` | `0` rows returned |
| `anon` read `member_benefit_usages` | `null` (blocked) |
| `anon` read `product_variants.cost_price_gbp` | Blocked (`permission denied for table product_variants`) |
| Customer A read own `member_benefit_usages` row | `1` row returned (allowed) |
| Customer B read Customer A's `member_benefit_usages` row | `0` rows returned (isolated) |
| Customer A insert fabricated `member_benefit_usages` row | Blocked by RLS |
| Customer A update `discount_gbp` on own `member_benefit_usages` row | Blocked (0 rows / error) |
| Customer A read `member_pricing_rules.min_margin_pct` | `0` rows returned |
| Customer A read `product_variants.cost_price_gbp` | Blocked |
| Customer A `GET /api/admin/peak-club/benefits` | `403` Forbidden |
| Customer A `PATCH /api/admin/peak-club/benefits` | `403` Forbidden |

## 2. Supabase CLI / Security Advisor Note
- `supabase projects list` requires interactive `supabase login` (`AccessTokenRequiredError`), so Supabase Dashboard Advisor UI was not executed via CLI. All RLS, column privilege, and API RBAC checks were directly verified against the live staging project.
