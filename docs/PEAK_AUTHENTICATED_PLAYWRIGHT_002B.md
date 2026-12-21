# Peak Bikes — Authenticated Playwright Acceptance 002B

**Document ID:** `PEAK_AUTHENTICATED_PLAYWRIGHT_002B`  
**Suite:** `tests/e2e/customer-dashboard.spec.ts`  
**Screenshots:** `docs/screenshots/customer-dashboard/`

---

## 1. Execution Results (`npx playwright test --reporter=list`)
- **Unauthenticated, Auth Pages, Redirects & Storefront QA:** **8 / 8 PASS (`8.3s`)** against production server (`npx next start -p 3000 -H 127.0.0.1`).
  - Desktop (`1440×900`): `desktop-account-login.png`, `desktop-account-register.png`, `desktop-account-forgot-password.png`, `desktop-storefront-home.png`.
  - Mobile (`390×844`): `mobile-account-login.png`, `mobile-account-register.png`, `mobile-storefront-home.png`.
  - Zero horizontal overflow, zero console/network failures on tested routes, `>= 40px` mobile submit touch targets.
- **Authenticated Dashboard Flows (`/account`, `/account/orders`, `/account/profile`, `/account/addresses`):**
  - **Blocked on Staging Bootstrap:** Live registration, email verification, and authenticated session persistence require `public.customers` and `public.customer_addresses` on `eppddahwzrfeavsyxobz`.
