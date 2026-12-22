# Peak Bikes — Stripe Test-Mode Configuration 001

**Document ID:** `PEAK_STRIPE_TEST_MODE_CONFIGURATION_001`  
**Status:** **BLOCKED — Missing Stripe Test-Mode Credentials**

## 1. Staging `membership_plans` Current State (`eppddahwzrfeavsyxobz`)
- `peak_club_plus_monthly`: `£7.99`, `month`, `gbp`, `is_active = true`, `is_public = false`, `stripe_product_id = null`, `stripe_price_id = null`.
- `peak_club_plus_annual`: `£79.00`, `year`, `gbp`, `is_active = true`, `is_public = false`, `stripe_product_id = null`, `stripe_price_id = null`.

## 2. Owner Setup Required (Test Mode Only)
1. In Stripe Dashboard (**Test Mode**), create one product **Peak Club Plus** with two GBP recurring prices: `£7.99/month` and `£79.00/year`, and configure Stripe Customer Portal (plan switching, cancellation, invoice history).
2. Add `STRIPE_SECRET_KEY=sk_test_...` and `STRIPE_WEBHOOK_SECRET=whsec_...` to `.env.local` (never commit `.env.local` or paste secrets into chat).
3. Update `public.membership_plans` on staging `eppddahwzrfeavsyxobz` with the test `stripe_product_id` (`prod_...`) and `stripe_price_id` (`price_...`) values.
4. Register `/api/webhooks/subscriptions` in Stripe Test Mode Webhooks for `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, and `invoice.payment_failed`.
