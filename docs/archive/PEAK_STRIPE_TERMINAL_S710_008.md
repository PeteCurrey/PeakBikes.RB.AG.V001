# Peak Bikes — Stripe Terminal S710 008

**Document ID:** `PEAK_STRIPE_TERMINAL_S710_008`

- **UK Support & Architecture:** Stripe Reader S710 is UK-supported in GBP and uses **Server-Driven Integration (SDI)** (`payment_method_types: ['card_present']` + `stripe.terminal.readers.processPaymentIntent()`), avoiding local-network browser mDNS issues.
- **Implemented Routes & UI:** `/admin/pos` (`PosTerminalClient.tsx`), `/api/admin/pos/readers`, `/api/admin/pos/checkout` (gated by `orders:read` / `orders:fulfil`, reusing `calculateOrderTotals()`, `reserve_order_stock()`, and `audit_logs`).
- **Location:** `Peak Bikes Chesterfield`, `Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD, GB`.
- **Hardware Status:** **BLOCKED — HARDWARE & CREDENTIAL REQUIRED** for physical S710 pairing and live test-mode tap/chip-and-PIN verification.
