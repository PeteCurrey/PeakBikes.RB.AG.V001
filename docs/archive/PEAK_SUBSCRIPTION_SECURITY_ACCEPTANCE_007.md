# Peak Bikes — Subscription Security Acceptance 007

**Document ID:** `PEAK_SUBSCRIPTION_SECURITY_ACCEPTANCE_007`

- All `/api/account/peak-club/*` routes enforce `requireCustomerSession()` and scope queries to `customer.id`.
- Stripe webhook endpoint verifies raw-body HMAC signatures via `stripe.webhooks.constructEvent()` and fails closed when `STRIPE_WEBHOOK_SECRET` is absent.
- Migration `0019` enables RLS on `membership_plans`, `customer_subscriptions`, `subscription_events`, and `membership_entitlements`.
- **Staging Verification Status:** **VERIFIED LIVE on `eppddahwzrfeavsyxobz`** — Migration `0019` applied; live two-customer RLS & isolation check passed **`6 / 6`** (`membership_plans` readable, `customer_subscriptions` & `subscription_events` isolated by `current_customer_id()`, client self-insert and cross-customer mutation denied); Supabase security advisors returned zero new findings for `0019`.
