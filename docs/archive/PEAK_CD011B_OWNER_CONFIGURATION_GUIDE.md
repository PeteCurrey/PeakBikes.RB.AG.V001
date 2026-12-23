# PEAK CD011B — Owner Configuration Guide
**Target Staging Project:** `eppddahwzrfeavsyxobz` (`eppddahwzrfeavsyxobz.supabase.co`)  
**Production:** Read-only — do **not** modify production secrets or database.

## 1. Stripe Test-Mode Credentials (Local & Staging)
1. Open the **Stripe Dashboard** and toggle **Test mode** ON.
2. Copy your Test Mode keys (`sk_test_...` and `pk_test_...`).
3. Set them in your local `.env.local` and your Vercel **Preview/Staging** environment variables (never commit to Git or paste into chat):
   - `STRIPE_SECRET_KEY=sk_test_...`
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...`

## 2. Staging Test-Mode Webhook Endpoints
Create webhook endpoints in Stripe **Test Mode** pointing to your staging deployment URL (or use `stripe listen` locally):
- **Endpoint 1:** `https://<staging-domain>/api/webhooks/payments`
  - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled`, `charge.refunded`, `charge.dispute.created`
- **Endpoint 2:** `https://<staging-domain>/api/webhooks/subscriptions`
  - Events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`
- Store the signing secret as `STRIPE_WEBHOOK_SECRET=whsec_...` in `.env.local` / Vercel Staging.

## 3. Peak Club Plus Test-Mode Prices
1. In Stripe **Test Mode**, create (or reuse) a product named `Peak Club Plus`.
2. Create two recurring GBP prices:
   - Monthly: **£7.99 GBP / month**
   - Annual: **£79.00 GBP / year**
3. Update `public.membership_plans` on staging `eppddahwzrfeavsyxobz` ONLY:
   - Set `stripe_price_id` on `peak_club_plus_monthly` and `peak_club_plus_annual` to the respective test `price_...` IDs.
   - **Keep `is_public = false`** on both plans.

## 4. Staging QA Allowlist (`PEAK_CLUB_TEST_ALLOWLIST_EMAILS`)
- Set `PEAK_CLUB_TEST_ALLOWLIST_EMAILS=qa1@example.com,qa2@example.com` in staging/local env.
- Verify non-allowlisted customers receive `403 plan_not_public` on `POST /api/account/peak-club/checkout` and see no private plans on `/account/peak-club/upgrade`.
- Verify `VERCEL_ENV=production` always denies private plans regardless of allowlist.
