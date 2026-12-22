# PEAK CD010 — Membership Security Report
**Scope:** Peak Club Free & Peak Club Plus Subscriptions & Entitlements

## 1. Security & Entitlement Guarantees
- **Server-Side Authority:** `getCustomerEntitlementContext()` resolves `customer_subscriptions` strictly from `requireCustomerSession()` (`customer.id`). Customers cannot fabricate active status or switch tiers via API payloads.
- **Checkout Session Payment Gating:** `processStripeSubscriptionEvent()` (`checkout.session.completed`) sets `status: 'active'` only when `session.payment_status` is `'paid'` or `'no_payment_required'`; unpaid sessions remain `'incomplete'` and do not grant `hasPlusAccess`.
- **Entitlement Revocation:** `evaluateSubscriptionAccess()` revokes Plus access immediately on `canceled` (after `current_period_end`), `unpaid`, `expired`, or expired `grace_period` (`gracePeriodEndsAt`).
- **Customer Isolation:** `PATCH /api/account/peak-club/subscription` queries `customer_subscriptions` scoped by `.eq('customer_id', customer.id)`; unauthenticated `POST /api/account/peak-club/checkout` returns `401`.
- **Safe Defaults Maintained:** `membership_plans.is_public = false`, `stripe_price_id = null`, and `member_product_pricing` / `enhanced_delivery` / `priority_support` remain `is_feature_enabled = false`.
