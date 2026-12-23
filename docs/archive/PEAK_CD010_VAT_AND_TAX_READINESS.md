# PEAK CD010 — VAT & Tax Readiness
**Business:** Peak Bikes, Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD, United Kingdom (VAT Registered)

## 1. Status A — VAT Calculation Readiness: **PASS**
- Public retail prices are VAT-inclusive (`£1,200.00` inc 20% VAT = `£1,000.00` net + `£200.00` VAT).
- `calculateOrderTotals()` extracts VAT from VAT-inclusive line totals (`vat = netLine - netLine / (1 + taxRate)`) without double-applying VAT.
- `computeSubscriptionVatBreakdown()` calculates UK 20% VAT breakdown on Peak Club Plus plans.
- `buildOrderCheckoutLineItems()` transmits exact VAT-inclusive GBP amounts in pence to Stripe Checkout, matching `orders.total_gbp` and `orders.vat_total_gbp`.
- Staff/trade VAT display toggles affect presentation only for authorised staff/trade accounts and never alter retail checkout amounts.

## 2. Status B — Stripe Tax Automation Readiness: **NOT VERIFIED / NOT ENABLED**
- Automatic Stripe Tax (`automatic_tax: { enabled: true }`) is not enabled in code or Stripe Dashboard.
- Enabling Stripe Tax requires Peak Bikes' verified UK VAT registration number and Stripe Tax Dashboard configuration in test mode first (never invented or exposed in documentation).
