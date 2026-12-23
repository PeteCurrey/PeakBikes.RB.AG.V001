# PEAK CD010 — Payment Security Audit
**Scope:** Checkout, Order Creation, Discounts, Shipping, VAT, and Payment State Authority

## 1. Server-Side Payment Controls Verified
1. **Authoritative Pricing (`POST /api/checkout`):** Variant prices (`product_variants.price_gbp`), tax classes (`tax_classes`), shipping rules (`shipping_methods`), and Peak Club Plus member pricing rules (`member_pricing_rules`) are loaded exclusively server-side. Client-submitted prices or discount amounts are never trusted.
2. **Stock & Discount Atomicity:** `reserve_order_stock()` and `reserve_discount_atomic()` execute before Stripe Checkout Session creation; invalid/exhausted discounts roll back reserved stock.
3. **Order Idempotency:** `checkoutInputSchema` requires `idempotencyKey`, and `orders.idempotency_key` prevents duplicate order creation on retries.
4. **Payment Confirmation Authority:** `/checkout/return` and `GET /api/checkout/session` never mutate `orders.status` or `orders.payment_status`. Orders transition to `confirmed` / `paid` exclusively via cryptographically verified Stripe webhooks (`POST /api/webhooks/payments`).
5. **Cost & Margin Isolation:** `product_variants.cost_price_gbp` and `order_items.unit_cost_gbp` are blocked for `anon` and `authenticated` customers at the PostgreSQL layer and gated in admin APIs by `products:cost_read`.
