# PEAK CD008 — Member Pricing Rules
**Evaluator:** `evaluateMemberProductPrice()` in `src/lib/customer/benefits-rules.ts`

## Commercial & Security Rules
1. **Server-Side Authority:** Customer-submitted prices, discounts, or membership flags are ignored. Entitlements are resolved strictly from the authenticated customer's `customer_subscriptions` and `membership_entitlements` state.
2. **VAT-Inclusive Pricing:** All retail and member prices are calculated VAT-inclusive (`£1,200` inc 20% VAT = `£1,000` net + `£200` VAT).
3. **Minimum Net Margin Floor:**
   - Net price is derived as `candidatePrice / (1 + taxRatePct / 100)`.
   - The evaluator enforces `(netPrice - costPriceGbp) / netPrice >= minMarginPct / 100`.
   - If the candidate discount would breach the floor, the unit price is clamped up to the minimum compliant VAT-inclusive price (or blocked if the base price is already at/below the floor).
4. **Missing Cost Protection:** When `costPriceGbp` is `null` or missing and `allowMissingCost` is `false`, member pricing is rejected (`missing_cost`).
5. **Non-Stacking Best-Offer Rule:** Member pricing never stacks with promotional voucher codes or staff/trade pricing overrides. Whichever permitted offer delivers the higher saving is applied.
6. **Cost Isolation:** `cost_price_gbp` and margin percentages are never returned to customer API responses or UI components.
