# Peak Bikes — Dependency Compatibility Report 001B

**Document ID:** `PEAK_DEPENDENCY_COMPATIBILITY_001B`  
**Audit Date:** 2026-12-21

---

## 1. Compatibility Investigation & Resolution

| Package | Previous State | Current State | Finding & Action |
| :--- | :--- | :--- | :--- |
| **Next.js** | `16.5.1` | `16.5.1` | App Router + Webpack/Turbopack. Removed `next lint` CLI in Next.js 16. |
| **ESLint & `eslint-config-next`** | Missing (`next lint` failed) | `eslint@10.17.0` + `eslint-config-next@16.5.3` | Added `eslint.config.mjs` (flat config with `core-web-vitals`) and updated `package.json` `"lint": "eslint ."`. |
| **TypeScript** | `7.0.2` (preview/incompatible with `typescript-eslint`) | **`~6.0.3` (`6.0.3` in `devDependencies`)** | `eslint-config-next@16.5.3` declares `peerOptional typescript >=4.8.4 <6.1.0` and its bundled `typescript-eslint@8.56.0` threw `typescript-eslint does not support TS 7.0`. Aligning to `typescript@~6.0.3` resolved the crash completely. |
| **React & React DOM** | `18.3.1` | `18.3.1` *(preserved)* | `next build` emits: `React 18 support is deprecated in Next.js 16 and will be removed in Next.js 17.` Preserved `18.3.1` in `001B` to avoid breaking `framer-motion@11.3.19`, `@gsap/react@2.1.2`, and `react-router-dom@6.26.2` peer dependencies mid-audit. |
| **Stripe SDK** | Not installed | `stripe` (installed) | Required for `stripe.webhooks.constructEvent()` in `/api/webhooks/payments`. |

---

## 2. ESLint Results After Resolution
- **001A Security & Payment Files:** `npx eslint src/lib/payments/ src/lib/storage/ src/app/api/admin/documents/ src/app/api/webhooks/payments/ src/lib/admin/__tests__/security-001a.test.ts` → **0 errors, 0 warnings**.
- **Full Repository (`npm run lint`):** Executes cleanly and reports **65 pre-existing issues (43 errors, 22 warnings)** in legacy storefront/admin files (primarily `react/no-unescaped-entities` in `InfoPage.jsx`/`NotFoundPage.jsx` and `react-hooks/set-state-in-effect` in `PlpPage.jsx`). Left untouched per strict scope.

## 3. React 19 Upgrade Recommendation
Plan a dedicated dependency-upgrade PR **before** upgrading to Next.js 17:
- Upgrade `react` & `react-dom` to `^19.0.0` (matching existing `@types/react@^19.3.3` and `@types/react-dom@^19.3.0`).
- Remove unused legacy Vite/React 18 packages (`react-router-dom`, `vite`, `@vitejs/plugin-react`, `index.html`, `vite.config.js`).
- Verify `framer-motion`, `@gsap/react`, and `three` compatibility under React 19.
