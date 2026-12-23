# PEAK CD008A — Staging Test Results
**Target:** Staging-connected Next.js production server (`next start -p 3019` against `eppddahwzrfeavsyxobz`)

## 1. Authenticated Customer UI & RBAC Verification
- **Test Account:** `cd008a-test-a@peakbikes.test` (Peak Club Free tier on staging).
- `/account/peak-club`:
  - `Peak Club Free` active and accessible (`peakClubFreeActive: true`).
  - No paid `Plus Active` badge shown (`noActivePlusPaidBadge: true`).
  - Zero `cost_price_gbp` or `min_margin_pct` leakage in rendered HTML (`noCostOrMarginLeak: true`).
  - Desktop (`1440x900`) horizontal overflow: `false`.
  - Mobile (`390x844`) horizontal overflow: `false`.
- `/account/support`:
  - `Support Centre` accessible for Free customer (`supportCentreLoaded: true`).
- Admin API protection while authenticated as Customer A:
  - `GET /api/admin/peak-club/benefits` -> `403`.
  - `PATCH /api/admin/peak-club/benefits` -> `403`.

## 2. Benefit Logic & Safety Verification
- Pure benefit evaluators (`evaluateMemberProductPrice`, `evaluateEnhancedDelivery`, `classifyPrioritySupportTicket`, `computeSlaMet`) verified via 8 dedicated unit tests in `src/lib/admin/__tests__/benefits-008.test.ts` (margin floor clamping, missing-cost protection, non-stacking promo/staff overrides, `bike_freight` & postcode exclusions, SLA target & met calculation).
- Live Stripe checkout/subscription billing was **not** executed because `.env.local` contains live-mode Stripe credentials (`rk_live_` / `pk_live_`) and CD007A remains blocked.
