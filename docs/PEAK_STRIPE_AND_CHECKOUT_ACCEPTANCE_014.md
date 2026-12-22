# PEAK STRIPE AND CHECKOUT ACCEPTANCE (014)

**Directive:** 014

---

## 1. Checkout & Webhook Architecture (`LOCALLY VERIFIED`)

- **`/api/checkout`:** Recomputes all product/variant prices, UK 20% VAT, shipping thresholds (`£50` free UK delivery), and Peak Club Plus member pricing strictly server-side from Supabase. Uses `idempotency_key` deduplication and stock reservations.
- **`/api/webhooks/payments` & `/api/webhooks/subscriptions`:** Verify raw request body HMAC signatures via `STRIPE_WEBHOOK_SECRET` (fail-closed) and use concurrency-safe `webhook_events` leases.

---

## 2. Environment & Key Separation (`LIVE VERIFIED` / `LOCALLY VERIFIED`)

- **Vercel `Production` (`LIVE VERIFIED`):** `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` are configured in `Production`.
- **Local `.env.local` (`LOCALLY VERIFIED`):** Currently holds live-mode key prefixes (`rk_live_51...`, `pk_live_51...`). `validateStripeEnvironment()` in `src/lib/payments/stripe-client.ts` strictly rejects live-mode keys whenever `VERCEL_ENV !== 'production'`.
- **Action Required Before Local Test-Mode Checkout / Launch:**
  1. Use **test-mode** Stripe keys (`rk_test_` / `sk_test_`, `pk_test_`) in local `.env.local`.
  2. Confirm live-mode webhook endpoint `/api/webhooks/payments` and `/api/webhooks/subscriptions` in Stripe Dashboard (Live Mode) and complete a controlled end-to-end payment verification before enabling live customer checkout.
