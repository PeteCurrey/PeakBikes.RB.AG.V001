# PEAK CD010A — Subscription Lifecycle Verification
**Target:** `src/lib/payments/stripe-billing.ts`, `src/lib/customer/entitlement-rules.ts`, `src/lib/customer/entitlements.ts`

## 1. Lifecycle & Edge Cases Verified
- **Unpaid initial checkout:** `checkout.session.completed` with `payment_status !== 'paid'` / `'no_payment_required'` stores `status = 'incomplete'`, which `evaluateSubscriptionAccess()` denies (`hasPlusAccess: false`).
- **Paid initial checkout & renewals:** `status = 'active'` with valid `currentPeriodEnd` grants `hasPlusAccess: true`.
- **Past-due / failed renewal:** Controlled by `GRACE_PERIOD_DAYS = 3` (`gracePeriodEndsAt`); once expired, `hasPlusAccess: false`.
- **Cancellation at period end vs immediate:** `cancelAtPeriodEnd: true` retains access until `currentPeriodEnd`, then revokes; `canceled` without `cancelAtPeriodEnd` or `expired` / `unpaid` revokes immediately.
- **Out-of-order events:** `processStripeSubscriptionEvent()` compares `event.created * 1000` against `last_stripe_event_created_at` and logs `*.stale_ignored` without overwriting newer state.
- **Default commercial safety:** `membership_plans.is_public = false`, `stripe_price_id = null`, and paid entitlements (`member_product_pricing`, `enhanced_delivery`, `priority_support`) remain `is_feature_enabled = false`.
