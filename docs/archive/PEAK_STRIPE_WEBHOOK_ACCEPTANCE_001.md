# Peak Bikes — Stripe Webhook Acceptance 001

**Document ID:** `PEAK_STRIPE_WEBHOOK_ACCEPTANCE_001`

- **Cryptographic Signature Verification & Tamper Rejection:** **PASS — locally verified only** (`constructStripeSubscriptionEvent` in `subscriptions-007.test.ts` verified valid signature, `401` on tampered body, and `401` on missing signature).
- **Staging Endpoint Fail-Closed:** **PASS — externally verified** (`POST /api/webhooks/subscriptions` rejects unsigned requests).
- **Live Stripe Webhook Delivery, Out-of-Order & Retry Acceptance:** **BLOCKED** — requires `STRIPE_WEBHOOK_SECRET` (`whsec_...`) and Stripe Test Mode / Stripe CLI delivery.
