# PEAK CD009 — Regression Results
**Target:** Peak Bikes Repository + Staging `eppddahwzrfeavsyxobz`

| Suite | Scope | Result |
|---|---|---|
| `src/lib/admin/__tests__/*.test.ts` | Accounting, CD004, CSV, CMS, CRM, Customer, E2E, Integrations, Inventory, Marketing, Orders, Peak Club Free, RBAC, Security, Services, CD007, CD008, CD009 | **98/98 Passed** |
| `tests/e2e/stripe-009.spec.ts` | Webhook signature rejection (`401`), Peak Club checkout auth (`401`), session lookup (`400`), `/checkout` render (`200`, no key leakage) | **5/5 Passed** |
| `tests/e2e/benefits-008.spec.ts` | Admin benefits RBAC (`401`), `/account/peak-club` auth redirect, VAT-inclusive storefront | **3/3 Passed** |
| `tests/e2e/customer-dashboard.spec.ts` | Login, registration, forgot-password, `/account/*` auth guards, `/api/*` auth guards, storefront, `/admin` guard, mobile overflow | **8/8 Passed** |
| Pre-existing repo-wide `npm run lint` | Unrelated legacy files (`ThreeDCanScroll.jsx`, `GlobalSearchModal.tsx`, `ProductsManager.tsx`, `LoginAuthModal.tsx`, `PlpPage.jsx`, etc.) | **44 errors, 22 warnings** (baseline unchanged; not modified) |
