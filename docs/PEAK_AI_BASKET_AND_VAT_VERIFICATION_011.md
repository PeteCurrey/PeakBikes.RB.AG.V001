# PEAK AI BASKET AND VAT VERIFICATION — CD-011

## 1. VAT & Pricing Integrity
- **VAT-Inclusive Default:** `UnifiedBikeBuilder.tsx` uses `formatVatDisplayPrice` (`src/lib/pricing/vat.ts`) locked to `inc_vat` (`canToggleVat = false`) for public/standard customers. `VatToggle` is hidden for unauthorised users.
- **20% UK VAT Reconciliation:** Unit Test 23 verifies `£1,200 inc. VAT` reconciles to `£1,000 ex. VAT` + `£200 VAT`.
- **Basket & Checkout Integrity:** Items are added to `CartContext` only after explicit user confirmation in the `Confirm Bike Build Basket Addition` modal; incompatible and out-of-stock items are excluded; checkout uses `/checkout`.
