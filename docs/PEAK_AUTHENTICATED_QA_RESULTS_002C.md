# Peak Bikes — Authenticated QA Results 002C

**Document ID:** `PEAK_AUTHENTICATED_QA_RESULTS_002C`  
**Suites:** `tests/e2e/customer-authenticated.spec.ts` & `tests/e2e/customer-dashboard.spec.ts`

---

## 1. Live Authenticated Playwright Results (`npx playwright test --workers=1 --reporter=list`)
- **Result:** **`9 / 9` PASS (`21.1s`)** against `npx next start -p 3100` connected to staging `eppddahwzrfeavsyxobz`.
- **Verified Live Flows:**
  1. Verified-email CRM customer linking on login (`customer.account_linked` recorded in `audit_logs`).
  2. `/account` Overview renders real customer name, order count, address count, and recent order.
  3. `/account/orders` & `/account/orders/[id]` render Customer A's order & DPD tracking (`DPD-...`) while hiding Customer B's order.
  4. `/account/addresses` creates and persists a UK-normalised address (`S10 2AA`).
  5. `/account/profile` displays verified customer profile and privacy controls.
  6. Unauthenticated redirects (`/account/*` → `/account/login`, `/admin` → `/admin/login`), form validation, storefront `Sign In` header icon, `0` console errors, and `0` horizontal overflow at `1440×900` and `390×844`.
- **Captured Screenshots (`docs/screenshots/customer-dashboard/`):**
  - Desktop (`1440×900`): `desktop-auth-overview.png`, `desktop-auth-orders.png`, `desktop-auth-order-detail.png`, `desktop-auth-addresses.png`, `desktop-auth-profile.png`, `desktop-account-login.png`, `desktop-account-register.png`, `desktop-account-forgot-password.png`, `desktop-storefront-home.png`.
  - Mobile (`390×844`): `mobile-auth-overview.png`, `mobile-auth-orders.png`, `mobile-account-login.png`, `mobile-account-register.png`, `mobile-storefront-home.png`.
