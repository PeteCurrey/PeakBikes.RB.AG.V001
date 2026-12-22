# PEAK CD011 — Webhook External Verification
**Status:** **Blocked on External Stripe Test-Mode Credentials & Stripe CLI**

- Live Stripe CLI forwarding (`stripe listen`) and external test webhook delivery against `/api/webhooks/payments` and `/api/webhooks/subscriptions` could **not** be executed (`stripe not found` and `rk_live_` in `.env.local`).
- Local cryptographic signature rejection (`401` on missing/forged `stripe-signature`) and 60-second lease concurrency/crash-recovery unit tests (`webhook-recovery-010a.test.ts`) remain verified.
