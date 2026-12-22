# PEAK CD009 — Release Gate Status
**Directive:** Creative Directive 009 — Stripe Payments, Checkout & Peak Club Plus Commercial Activation (Test Mode)  
**Target Staging Project:** `eppddahwzrfeavsyxobz`  
**Acceptance Decision:** **B. STAGING ACCEPTED WITH RESTRICTIONS**

## 1. Completed & Verified
- Hardened `checkout.session.completed` payment-status gating (`paid` / `no_payment_required` vs `payment_pending`), `charge.dispute.created`, and universal `webhook_events` idempotency.
- Enforced live-key rejection (`sk_live_` / `rk_live_`) across both ecommerce (`getStripeServerClient`) and subscription (`getStripeBillingClient`) clients.
- Fixed `/checkout` missing `CartProvider` wrapper.
- Passed `tsc --noEmit`, targeted `eslint`, `98/98` unit tests, `next build --webpack`, and `16/16` Playwright tests.
- Membership plans remain `is_public = false` and benefit entitlements remain disabled (`false`) by default.

## 2. Outstanding External Dependencies (Blockers for Full Acceptance)
1. **Stripe Test-Mode Keys Missing in `.env.local`:** `.env.local` currently contains `rk_live_` / `pk_live_` keys. Replace with `sk_test_...`, `pk_test_...`, and `whsec_...` to execute real Stripe test-mode Checkout Sessions and subscriptions against `api.stripe.com`.
2. **Staging `membership_plans.stripe_price_id`:** Currently `null` for `peak_club_plus_monthly` and `peak_club_plus_annual`. Populate with test-mode recurring GBP price IDs once test keys are configured.
3. **Stripe Tax VAT Registration Number:** Automatic Stripe Tax requires Peak Bikes' verified UK VAT registration number and Stripe Tax Dashboard configuration in test mode.
