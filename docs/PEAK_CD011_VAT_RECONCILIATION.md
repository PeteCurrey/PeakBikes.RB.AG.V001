# PEAK CD011 — VAT Reconciliation
**Status:** **Core UK VAT Engine Verified Locally; External Stripe Transaction Reconciliation Blocked**

- Core UK 20% VAT calculation (`calculateOrderTotals()`, `computeSubscriptionVatBreakdown()`, `buildOrderCheckoutLineItems()`) is verified by unit tests (`£1,200` inc 20% VAT = `£1,000` net + `£200` VAT; exact pence match).
- External reconciliation against genuine Stripe test-mode Checkout Sessions and invoices is **blocked** until `sk_test_...` / `pk_test_...` credentials are supplied.
- Stripe Tax automation remains **NOT ENABLED** (requires verified UK VAT registration number).
