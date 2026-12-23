# PEAK CD008 — Delivery Benefits
**Evaluator:** `evaluateEnhancedDelivery()` in `src/lib/customer/benefits-rules.ts`

## Policy Behaviour
- **Default Draft Thresholds:** Standard free delivery at `£50.00` vs Peak Club Plus free delivery at `£25.00` on eligible standard UK deliveries (default `is_active = false` awaiting commercial activation).
- **Exclusions:**
  - Excluded shipping classes (e.g. `oversized`, `bike_freight`, `specialist`).
  - Excluded product IDs and category IDs.
  - Excluded postcode prefixes (normalised case-insensitive prefix match, e.g. `HS`, `ZE`).
- **Subsidy Cap:** `max_subsidy_gbp` caps the maximum shipping fee waived per order.
- **Usage Tracking:** Applied delivery subsidies are logged to `member_benefit_usages` (`benefit_key = 'enhanced_delivery'`).
