# PEAK MERCHANDISING QA 011

## 1. Unit Tests (`node --test src/lib/admin/__tests__/merchandising-011.test.ts`)
- **7/7 passed**:
  1. All 7 managed storefront destinations (`/`, `/bikes`, `/bikes/mountain`, `/bikes/road`, `/bikes/gravel`, `/bikes/electric`, `/bikes/kids`) registered.
  2. 10 structured block types validated cleanly.
  3. XSS / unsafe markup stripping (`<script>`, `<iframe>`, `onclick`).
  4. Media upload MIME & size validation (8 MB images, 40 MB videos).
  5. In-use media asset deletion protection (`findMediaAssetUsages`).
  6. Collection & merchandising config schemas exclude price/stock overrides.
  7. RBAC separation (`cms:write`, `cms:publish`, `media:manage`, `merchandising:manage`).

## 2. Production Build & TypeScript
- **`npm run build`:** Passed (`104/104` routes compiled cleanly in Next.js 16.5.1 Turbopack).
- **`npx tsc --noEmit`:** Passed (`0` errors).

## 3. ESLint (Directive 011 Files)
- **0 errors** across `src/lib/admin/merchandising.ts`, `src/lib/admin/merchandising-loader.ts`, `src/lib/storefront/merchandising.ts`, `src/lib/admin/permissions.ts`, `src/lib/admin/navigation.ts`, `src/app/api/admin/merchandising/*`, `src/components/admin/merchandising/*`, and `src/app/(admin)/admin/(protected)/merchandising/*` (2 `@next/next/no-img-element` warnings matching `images.unoptimized: true`).

## 4. Production-Mode Playwright E2E (`npx next start`)
- **16/16 passed (`25.9s`, 4 workers)** across:
  - `merchandising-studio-011.spec.ts` (3/3): Unauthenticated `401` on all 9 Merchandising Studio & cron endpoints, `/admin/login` redirect on all 10 admin routes, public `/bikes` & `/bikes/mountain` storefront rendering without admin dependencies.
  - `editorial-commerce-010.spec.ts` (5/5): Desktop `1440×900`, Tablet `768×1024`, Mobile `390×844` visual/overflow/SEO/sitemap/commerce journey verification.
  - `editorial-commerce-009.spec.ts` (5/5): Editorial landing page, 5 category hubs, subcategory PLPs, mega-menu, mobile overflow.
  - `benefits-008.spec.ts` (3/3): Admin API 401 gate, Peak Club auth redirect, VAT-inclusive storefront pricing.
