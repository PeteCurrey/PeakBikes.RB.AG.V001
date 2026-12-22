# PEAK CD009 — VAT & Tax Verification
**Business:** Peak Bikes, Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD, United Kingdom (VAT Registered)

## 1. VAT Calculation & Presentation
- All public-facing retail prices are VAT-inclusive (e.g., `£1,200.00` inc 20% VAT = `£1,000.00` net + `£200.00` VAT).
- `calculateOrderTotals()` in `src/lib/admin/orders.ts` extracts UK VAT from VAT-inclusive line totals (`vat = netLine - netLine / (1 + taxRate)`) without double-applying VAT.
- `buildOrderCheckoutLineItems()` passes exact VAT-inclusive GBP amounts in pence to Stripe Checkout so the amount collected matches `orders.total_gbp` and `orders.vat_total_gbp`.
- Staff/trade VAT display toggles affect presentation only for authorised roles and never alter the payable amount for ordinary retail customers.

## 2. Stripe Tax Dependency
- Automatic Stripe Tax (`automatic_tax: { enabled: true }`) is **not** enabled. Enabling Stripe Tax requires the verified Peak Bikes UK VAT registration number and Stripe Tax Dashboard configuration in test mode before staging activation.
