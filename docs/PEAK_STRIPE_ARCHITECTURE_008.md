# Peak Bikes — Stripe Architecture 008

**Document ID:** `PEAK_STRIPE_ARCHITECTURE_008`  
**Stripe Sandbox Account:** `acct_1Up6yV1LheID9Zy7` (Test Mode Only)

## 1. Dual-Channel Payment Architecture
- **Online Ecommerce:** Stripe Embedded Checkout (`ui_mode: 'embedded'`, `mode: 'payment'`, `currency: 'gbp'`) rendered inside `/checkout` via `@stripe/react-stripe-js` (`EmbeddedCheckoutProvider` + `EmbeddedCheckout`), returning to `/checkout/return?session_id={CHECKOUT_SESSION_ID}` where `GET /api/checkout/session` retrieves the authoritative Stripe Checkout Session.
- **Physical Point of Sale:** Stripe Reader S710 (UK GBP, Wi-Fi / 4G) via **Server-Driven Integration (SDI)** in `/admin/pos` (`/api/admin/pos/readers`, `/api/admin/pos/checkout`) using `card_present` PaymentIntents and `stripe.terminal.readers.processPaymentIntent()`.
- **Shared Authority:** Both online and POS channels share `calculateOrderTotals()`, `tax_classes`, `reserve_order_stock()`, `order_items` immutable snapshots, `order_refunds`, and `audit_logs`.
- **VAT Architecture:** Peak Bikes is VAT registered; public prices are VAT-inclusive. `computeVatBreakdownFromGross()` and `VatToggle` (`Inc. VAT` / `Ex. VAT`) change display only and never alter the authoritative gross GBP amount charged by Stripe. Automatic Stripe Tax is intentionally not enabled to avoid conflicting with database `tax_classes`.
