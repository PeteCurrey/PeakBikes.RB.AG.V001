# Peak Bikes — Subscription Lifecycle QA 001

**Document ID:** `PEAK_SUBSCRIPTION_LIFECYCLE_QA_001`

- **Entitlement State Machine & Grace Policy:** **PASS — locally verified only** (`evaluateSubscriptionAccess` in `subscriptions-007.test.ts` verified `active`, `trialing`, `past_due` 3-day grace, `cancel_at_period_end`, `endedAt`, and `expired`).
- **Customer Isolation (RLS `0019`):** **PASS — externally verified** on staging `eppddahwzrfeavsyxobz` (`6 / 6` live two-customer RLS checks).
- **Live Stripe Test Clocks, Renewals, Plan Changes, Portal, Refunds & Disputes:** **BLOCKED** — requires Stripe test-mode credentials and configured test prices.
