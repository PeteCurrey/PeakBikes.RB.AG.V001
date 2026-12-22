# Peak Bikes — Stripe Final Acceptance 008

**Document ID:** `PEAK_STRIPE_FINAL_ACCEPTANCE_008`

- **IMPLEMENTED & VERIFIED (Local):** VAT breakdown & `VatToggle`, `buildOrderCheckoutLineItems`, Embedded Checkout `/checkout` & `/checkout/return`, `POST /api/checkout` & `GET /api/checkout/session`, extended Stripe webhook handler (`async_payment_*`, `charge.refunded`), Stripe refund integration in `/api/admin/returns`, and Stripe Terminal S710 SDI POS (`/admin/pos`, `/api/admin/pos/readers`, `/api/admin/pos/checkout`).
- **IMPLEMENTED & VERIFIED (Staging DB):** Migration `0020` (`202612210020_stripe_checkout_terminal_pos.sql`) applied and verified live on staging `eppddahwzrfeavsyxobz` (`stripe_terminal_locations` seeded with `Peak Bikes Chesterfield`, `stripe_terminal_readers`, and `orders` columns).
- **BLOCKED — CREDENTIAL REQUIRED:** Live Stripe Test Mode Checkout, Webhook delivery, Refunds, and Simulated Terminal APIs require `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, and `STRIPE_WEBHOOK_SECRET`.
- **BLOCKED — HARDWARE REQUIRED:** Physical Stripe Reader S710 tap/chip-and-PIN verification at Chesterfield.
- **Production & Live Mode:** Strictly **untouched**.
