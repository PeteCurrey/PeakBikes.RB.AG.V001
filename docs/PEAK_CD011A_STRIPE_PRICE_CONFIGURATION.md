# PEAK CD011A — Stripe Price Configuration
**Staging Supabase Project:** `eppddahwzrfeavsyxobz`

## 1. Agreed Staging Plan Baseline
| Plan Slug | Billing Interval | Gross Price (GBP) | VAT Rate | `is_public` | `stripe_price_id` |
|---|---|---:|---:|---|---|
| `peak_club_plus_monthly` | `month` | £7.99 | 20% | `false` | `null` |
| `peak_club_plus_annual` | `year` | £79.00 | 20% | `false` | `null` |

## 2. Owner Checklist (Once `sk_test_...` Is Configured)
1. Inspect existing Stripe **Test Mode** products to avoid duplicates.
2. Create (or reuse) `Peak Club Plus` test product with recurring GBP prices: £7.99/month and £79.00/year.
3. Update `public.membership_plans.stripe_price_id` on staging `eppddahwzrfeavsyxobz` only (never associate live Price IDs with staging; keep `is_public = false`).
4. Add staging test account emails to `PEAK_CLUB_TEST_ALLOWLIST_EMAILS` so only authorised test accounts can exercise private plan checkout.
