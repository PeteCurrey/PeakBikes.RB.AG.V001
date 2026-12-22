# Peak Bikes — Stripe VAT Acceptance 008

**Document ID:** `PEAK_STRIPE_VAT_ACCEPTANCE_008`

- `computeVatBreakdownFromGross(1200, 0.2)` verified: `grossGbp = 1200.00`, `netGbp = 1000.00`, `vatGbp = 200.00`.
- Zero-rated products (`zero_rated_0`, `0%`) verified: `grossGbp = 100.00`, `netGbp = 100.00`, `vatGbp = 0.00`.
- `VatToggle` (`Inc. VAT` / `Ex. VAT`) in `PosTerminalClient.tsx` updates displayed figures only while keeping the Stripe PaymentIntent charge strictly equal to authoritative `grossGbp`.
