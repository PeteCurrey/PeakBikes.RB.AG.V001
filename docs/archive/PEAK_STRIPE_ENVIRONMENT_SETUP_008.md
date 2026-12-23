# Peak Bikes — Stripe Environment Setup 008

**Document ID:** `PEAK_STRIPE_ENVIRONMENT_SETUP_008`

## 1. Required Environment Variables (`.env.example`)
- `STRIPE_SECRET_KEY` (`sk_test_...` — server-only; `getStripeServerClient()` rejects `sk_live_` in sandbox/staging)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (`pk_test_...` — browser Embedded Checkout)
- `STRIPE_WEBHOOK_SECRET` (`whsec_...` — generated per registered test webhook endpoint or Stripe CLI)
- `STRIPE_TERMINAL_LOCATION_ID` (`tml_...` — optional override; auto-created for Peak Bikes Chesterfield if unset)

## 2. Manual Setup Steps
1. Obtain test-mode `sk_test_...` and `pk_test_...` from Stripe Dashboard (**Test Mode** for `acct_1Up6yV1LheID9Zy7`) and place them in `.env.local` and Vercel Staging environment variables.
2. Register `/api/webhooks/payments` in Stripe Test Mode Webhooks (or forward via `stripe listen --forward-to localhost:3000/api/webhooks/payments`) and set the generated `whsec_...` in `STRIPE_WEBHOOK_SECRET`.
