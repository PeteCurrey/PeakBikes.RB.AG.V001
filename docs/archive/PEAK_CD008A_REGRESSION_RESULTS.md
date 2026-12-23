# PEAK CD008A — Regression Results
**Target:** Peak Bikes Repository + Staging `eppddahwzrfeavsyxobz`

| Check | Exact Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | **Passed** (0 errors) |
| Unit Tests | `node --test src/lib/admin/__tests__/*.test.ts` | **Passed** (`93/93` passed, `0` failed, `0` skipped) |
| Production Build | `npx next build --webpack` | **Passed** (`96/96` static pages generated; React 18 deprecation warning in Next.js 16 noted) |
| Playwright Benefits & Dashboard Suites | `npx playwright test tests/e2e/benefits-008.spec.ts tests/e2e/customer-dashboard.spec.ts --workers=1 --reporter=list` | **Passed** (`11/11` passed: 3 in `benefits-008.spec.ts`, 8 in `customer-dashboard.spec.ts`) |
| Targeted ESLint (CD008 files) | `npx eslint src/lib/customer/entitlement-rules.ts src/lib/customer/benefits-rules.ts src/lib/customer/benefits.ts src/app/api/checkout/route.ts src/app/api/account/support/route.ts src/app/api/admin/support/route.ts src/app/api/admin/peak-club/benefits/route.ts src/components/account/PeakClubClient.tsx src/components/account/SupportCentreClient.tsx src/components/admin/PeakClubBenefitsManager.tsx` | **Passed** (0 errors, 0 warnings) |
| Repo-wide ESLint | `npm run lint` | **Failed on pre-existing non-CD008 files** (`66 problems: 44 errors, 22 warnings`, e.g. `ThreeDCanScroll.jsx`, `GlobalSearchModal.tsx`, `ProductsManager.tsx`, `LoginAuthModal.tsx`, `PlpPage.jsx`) |
