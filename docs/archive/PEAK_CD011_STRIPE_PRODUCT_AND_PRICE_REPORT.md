# PEAK CD011 — Stripe Product & Price Report
**Staging Supabase Project:** `eppddahwzrfeavsyxobz`

## 1. Staging `membership_plans` State (Inspected Live)
| Plan Slug | Name | Interval | Price | VAT Rate | Currency | `is_public` | `is_active` | `stripe_price_id` |
|---|---|---|---:|---:|---|---|---|---|
| `peak_club_plus_monthly` | Peak Club Plus — Monthly | `month` | £7.99 | `0.20` | `gbp` | `false` | `true` | `null` |
| `peak_club_plus_annual` | Peak Club Plus — Annual | `year` | £79.00 | `0.20` | `gbp` | `false` | `true` | `null` |

## 2. External Stripe Product/Price Creation Status
- **Blocked:** Test-mode Stripe products and recurring prices could not be created or associated because `.env.local` lacks `STRIPE_SECRET_KEY=sk_test_...`.
- **Safe Defaults Preserved:** Both plans remain `is_public = false` with `stripe_price_id = null`.
