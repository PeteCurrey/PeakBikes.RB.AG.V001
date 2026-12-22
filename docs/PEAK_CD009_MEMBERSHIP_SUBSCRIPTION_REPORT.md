# PEAK CD009 — Membership & Subscription Report
**Plans:** `peak_club_plus_monthly` (£7.99/mo), `peak_club_plus_annual` (£79.00/yr)

## 1. Current Staging State (`eppddahwzrfeavsyxobz`)
- Both plans exist in `membership_plans` with `is_public = false` and `stripe_price_id = null`.
- Paid membership checkout (`POST /api/account/peak-club/checkout`) and management (`PATCH /api/account/peak-club/subscription`, including Stripe Billing Portal) enforce `requireCustomerSession()`, duplicate-subscription checks (`409`), and `isStripeBillingConfigured()` (`503` until `sk_test_` and `stripe_price_id` are present).
- Subscription lifecycle events (`checkout.session.completed`, `customer.subscription.*`, `invoice.*`) drive `customer_subscriptions`, `subscription_events`, and `evaluateSubscriptionAccess()`, which governs `getCustomerEntitlementContext()` and all CD008 benefits (`member_product_pricing`, `enhanced_delivery`, `priority_support`).

## 2. External Verification Status
- **Blocked:** Creating real Stripe test-mode monthly/annual subscriptions, renewals, cancellations, and Customer Portal sessions requires `sk_test_` / `pk_test_` / `whsec_` keys and test `stripe_price_id` values on staging `membership_plans`.
