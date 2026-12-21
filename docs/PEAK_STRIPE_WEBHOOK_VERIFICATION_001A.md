# Peak Bikes — Stripe Webhook Verification 001A

**Document ID:** `PEAK_STRIPE_WEBHOOK_VERIFICATION_001A`  
**Files:** `src/lib/payments/stripe-webhook.ts`, `src/app/api/webhooks/payments/route.ts`, `src/lib/admin/__tests__/security-001a.test.ts`

---

## 1. Vulnerability Remediated
Previously, `src/app/api/webhooks/payments/route.ts` parsed `await req.json()` and computed:
`const signatureVerified = Boolean(webhookSecret && sigHeader)`
This only checked whether the `stripe-signature` HTTP header was non-empty, allowing any caller to forge `payment_succeeded` events when `STRIPE_WEBHOOK_SECRET` was set (or bypass verification entirely when unset).

## 2. Implemented Cryptographic Verification
1. **Unmodified Raw Body:** `POST /api/webhooks/payments` now reads `const rawBody = await req.text()` before any JSON parsing so HMAC-SHA256 verification matches the exact bytes sent by Stripe.
2. **Official SDK Verification:** `verifyAndParseStripeWebhook()` calls `stripe.webhooks.constructEvent(rawBody, sigHeader, secret, toleranceSeconds)` (default 300s replay window).
3. **Fail-Closed Secret Handling:** Missing or blank `STRIPE_WEBHOOK_SECRET` returns `500` (`webhook_secret_missing`) and never bypasses verification. Missing `stripe-signature` returns `401` (`missing_signature`). Invalid, tampered, or expired signatures return `401` (`invalid_signature`).
4. **Supported Stripe Events:**
   - `payment_intent.succeeded` → `payment_succeeded`
   - `payment_intent.payment_failed` / `payment_intent.canceled` → `payment_failed`
   - `checkout.session.completed` → `payment_succeeded`
   - `checkout.session.expired` → `reservation_expired`
5. **Order & Idempotency Integrity:**
   - Preserves `order_payments.provider_event_id` deduplication and `webhook_events` (`received` / `duplicate` / `processed` / `failed`) auditability.
   - Verifies `order.payment_intent_id === paymentIntentId` when an order already has a recorded PaymentIntent.
   - Verifies `amountGbp` matches `order.total_gbp` within `£0.01`.
   - Security-relevant rejections log `{ code, status, hasSignature }` without exposing secrets or raw signatures.

## 3. Automated Verification
Tested in `src/lib/admin/__tests__/security-001a.test.ts` (Tests 1–6) using `stripe.webhooks.generateTestHeaderString()`:
- Valid signature (`payment_intent.succeeded`), missing signature (`401`), forged signature (`401`), tampered raw body (`401`), expired timestamp (`401`), missing `STRIPE_WEBHOOK_SECRET` (`500`), and `checkout.session.expired` mapping all pass.
- **External Verification Pending:** Live Stripe CLI (`stripe listen --forward-to`) / Stripe Test Mode webhook delivery once `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are configured.
