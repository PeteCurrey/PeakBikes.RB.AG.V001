# Peak Bikes — Creative Directive 007: Peak Club Plus Subscription Infrastructure

**Document ID:** `PEAK_CREATIVE_DIRECTIVE_007`  
**Staging Project:** `eppddahwzrfeavsyxobz` (`Peak Bikes`, `eu-west-1`)  
**Migration Target:** `202612210019_peak_club_plus_subscriptions.sql`  
**Status:** Implemented Locally & Verified (`tsc`, `82/82` unit tests, ESLint, Webpack build); Pending `supabase_mcp` Sign-In for Staging `0019` Deployment & Live QA

## 1. Pre-Build Audit Findings
- **Stripe SDK:** `stripe: ^23.4.0` installed; existing `src/lib/payments/stripe-webhook.ts` uses `stripe.webhooks.constructEvent()` on raw body + `webhook_events` idempotency.
- **Environment:** `.env.local` has Supabase staging credentials (`eppddahwzrfeavsyxobz`); `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are not yet set in `.env.local` (checkout/portal routes fail closed with `503` when absent).
- **Schema:** Reconciled `0000`–`0018`; next migration is `0019`.
