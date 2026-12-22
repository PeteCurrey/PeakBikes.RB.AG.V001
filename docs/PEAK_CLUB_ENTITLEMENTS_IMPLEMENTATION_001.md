# Peak Bikes — Peak Club Entitlements Implementation 001

**Document ID:** `PEAK_CLUB_ENTITLEMENTS_IMPLEMENTATION_001`

- Central server-side guard `requirePeakClubPlus(entitlementKey)` in `src/lib/customer/entitlements.ts` and pure evaluator `evaluateSubscriptionAccess()` in `src/lib/customer/entitlement-rules.ts`.
- Explicit lifecycle handling: `active` & `trialing` (within `current_period_end`), `past_due` (3-day time-limited `grace_period_ends_at`, never indefinite), `canceled` (`cancel_at_period_end` retains access until `current_period_end`; immediate cancel revokes immediately), `expired`/`unpaid`/`incomplete` (denied).
