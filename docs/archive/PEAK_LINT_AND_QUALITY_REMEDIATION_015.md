# PEAK LINT AND QUALITY REMEDIATION (015)

**Directive:** 015  
**Execution Date:** 2026-12-22

---

## 1. Full ESLint Classification (`LOCALLY VERIFIED`)

Executed `npm run lint` (`eslint .`) across the entire repository:
- **Total:** `79` problems (`42` errors, `37` warnings).
- **Introduced by CD-014:** **0 errors**.
- **Pre-existing legacy errors (42 total):**
  - `35` `react/no-unescaped-entities` errors in legacy JSX views (`src/views/InfoPage.jsx`: 29, `src/views/NotFoundPage.jsx`: 2, `src/components/search/SearchModal.jsx`: 2, `src/components/ThreeDCanScroll.jsx`: 1, `src/views/BrandsPage.jsx`: 1) — **non-blocking legacy issues**.
  - `6` `react-hooks/set-state-in-effect` errors (`src/components/admin/GlobalSearchModal.tsx`: 2, `src/components/auth/LoginAuthModal.tsx`: 1, `src/components/motion/ScrubHero.tsx`: 1, `src/components/search/SearchModal.jsx`: 1, `src/views/PlpPage.jsx`: 1) — **pre-existing application issues**.
  - `1` `@next/next/no-html-link-for-pages` (`src/components/admin/ProductsManager.tsx:199`, `<a href="/api/admin/products/export/">` file download anchor) — **non-blocking legacy issue**.
- No ESLint rules were disabled or weakened.

---

## 2. TypeScript, Unit/Integration & `research.ts` Path-Alias Investigation (`LOCALLY VERIFIED`)

- **`npx next typegen && npx tsc --noEmit`:** **0 errors**.
- **`node --test src/lib/admin/__tests__/*.test.ts`:** **114 / 114 passed** (`905.09ms`).
- **`tests/unit/ai-assistant.test.mjs` investigation:** Fails under bare `node --test` because `src/lib/chatbot/research.ts` imports `@/lib/supabase/server` using Next.js's `@/*` `tsconfig` path alias, and bare Node ESM does not resolve `@/` or extensionless `.ts` imports (`../supabase/server` without `.ts`) without a loader. The full AI assistant, compatibility, security, and Bike Builder logic is verified end-to-end in `tests/e2e/ai-assistant.spec.ts` (all 6 E2E tests passed).
