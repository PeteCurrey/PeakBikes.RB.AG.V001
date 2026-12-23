# PEAK CD009 — Checkout Verification
**Scope:** Standard Ecommerce Embedded Checkout (`POST /api/checkout`, `GET /api/checkout/session`, `/checkout/return`)

## 1. Server-Side Checkout Integrity
- `POST /api/checkout` computes all line totals, UK VAT, Peak Club Plus member pricing (when active), discounts, and shipping server-side from authoritative `product_variants` and `shipping_methods` records.
- Stock (`reserve_order_stock`) and discount codes (`reserve_discount_atomic`) are reserved atomically before Stripe Embedded Checkout Session creation (`ui_mode: 'embedded'`).
- `buildOrderCheckoutLineItems()` reconciles itemised lines and shipping in GBP pence to match `order.total_gbp` to the exact penny.
- `/checkout/return` queries `GET /api/checkout/session` (which reads `stripe.checkout.sessions.retrieve(sessionId)`) for display only and **never** marks an order as paid or confirmed on redirect. Authoritative confirmation happens exclusively via `POST /api/webhooks/payments`.

## 2. External Test-Mode Execution Status
- **Blocked:** Genuine Stripe test-mode Checkout Session creation against `api.stripe.com` could not be executed because `.env.local` currently contains `rk_live_` / `pk_live_` keys and `isStripeTestModeConfigured()` intentionally refuses live keys.
