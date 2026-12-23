# PEAK PRODUCTION REGRESSION RESULTS (014)

**Directive:** 014  
**Execution Date:** 2026-12-21  
**Environment:** Local workspace (`main` + uncommitted CD009–CD011B-1 changes)

---

## 1. Automated Verification Summary (`LOCALLY VERIFIED`)

| Check | Command | Result | Details |
|---|---|---|---|
| TypeScript & Next Typegen | `npx next typegen && npx tsc --noEmit` | **PASSED** | **0 errors** |
| Unit & Integration Tests | `node --test src/lib/admin/__tests__/*.test.ts` | **PASSED** | **114 / 114 passed** (`1230.69ms`) |
| Production Build | `rm -rf .next && npm run build` | **PASSED** | Next.js `16.5.1` (Turbopack); compiled in `6.4s`, TypeScript in `12.6s`, **105/105** static pages generated |
| Playwright E2E Suite | `npx playwright test tests/e2e/merchandising-studio-011.spec.ts tests/e2e/editorial-commerce-010.spec.ts tests/e2e/editorial-commerce-009.spec.ts tests/e2e/benefits-008.spec.ts tests/e2e/customer-dashboard.spec.ts` | **PASSED** | **24 / 24 passed** (`26.0s`, 5 workers, 0 failed, 0 skipped) |
| Full-Repo ESLint | `npm run lint` | **NOT RE-RUN IN 014** | Prior baseline documented in CD011A/011B-1: 42 pre-existing errors in unrelated legacy files; 0 new errors in Merchandising/Editorial files (`DOCUMENTATION VERIFIED`) |

---

## 2. Playwright Suite Coverage (`LOCALLY VERIFIED`)

All 24 tests passed across:
1. `merchandising-studio-011.spec.ts` — unauthenticated API `401` rejection, `/admin/merchandising/*` redirect to `/admin/login`.
2. `editorial-commerce-010.spec.ts` — desktop/tablet/mobile zero horizontal overflow, filtering, sorting, quick-view, basket add/qty/remove, `sitemap.xml`, `robots.txt`.
3. `editorial-commerce-009.spec.ts` — `/bikes` 7-section editorial landing, all 5 category pages, SEO metadata, JSON-LD, mega-menu routing, `/bikes/all` and `/bikes/full-suspension` filtering.
4. `benefits-008.spec.ts` — Peak Club Plus regression, VAT-inclusive storefront pricing, unauthenticated admin benefits API rejection.
5. `customer-dashboard.spec.ts` — `/account/login`, `/account/register`, `/account/forgot-password`, protected `/account/*` & `/api/account/*` redirects/`401`.
