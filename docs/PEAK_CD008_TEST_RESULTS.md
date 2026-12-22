# PEAK CD008 — Test Results
**Environment:** Local repository + staging config (`.env.local`, no live charges)

## 1. Automated Quality Gates
| Gate | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | **Passed** (0 errors) |
| ESLint (CD008 files) | `npx eslint ...` (all 10 created/modified TS/TSX files) | **Passed** (0 errors, 0 warnings) |
| Unit Tests | `node --test src/lib/admin/__tests__/*.test.ts` | **Passed** (93/93 tests passing, including 8 new CD008 tests in `benefits-008.test.ts`) |
| Production Build | `npx next build --webpack` | **Passed** (96/96 static pages generated; React 18 deprecation warning in Next.js 16 noted) |
| Playwright E2E | `npx playwright test tests/e2e/benefits-008.spec.ts --workers=1 --reporter=list` | **Passed** (3/3 tests passing: admin API 401 guard, customer auth redirect, VAT-inclusive storefront without cost/margin leakage) |

## 2. Coverage Summary (`benefits-008.test.ts`)
- Inactive entitlement rejection.
- VAT-inclusive 10% member pricing with margin-floor compliance.
- Margin floor clamping (`min_margin_pct = 15%`).
- Missing cost protection (`allow_missing_cost = false`).
- Non-stacking best-offer wins against promo codes and staff/trade overrides.
- Enhanced delivery threshold (£25 vs £50) and `bike_freight` / remote postcode (`HS`) exclusions.
- Priority support classification (`plus` 12h vs `free` 48h) and `computeSlaMet()`.
