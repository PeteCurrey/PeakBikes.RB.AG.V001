# PEAK CD011 — Regression Results
**Target:** Peak Bikes Repository + Staging Config (`eppddahwzrfeavsyxobz`)

| Check | Exact Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | **Passed** (`0` errors) |
| Unit Tests | `node --test src/lib/admin/__tests__/*.test.ts` | **`103/104` passed** (`1` failure in unrelated `src/lib/admin/__tests__/permissions.test.ts:56` because `'MERCHANDISING STUDIO'` was added to `ADMIN_NAV_SECTIONS` outside CD011; all payment, webhook, subscription, benefits, and security tests passed) |
| Playwright E2E | `npx playwright test tests/e2e/stripe-009.spec.ts tests/e2e/benefits-008.spec.ts tests/e2e/customer-dashboard.spec.ts --workers=1 --reporter=list` | **Passed** (`16/16` passed) |
