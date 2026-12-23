# Peak Bikes — Customer Auth Acceptance 002A

**Document ID:** `PEAK_CUSTOMER_AUTH_ACCEPTANCE_002A`

---

## 1. Externally Verified Auth & Routing Behaviour (Playwright against `next start`)
- `/account`, `/account/orders`, `/account/profile`, and `/account/addresses` all redirect unauthenticated visitors to `/account/login?next=...`.
- `/admin` continues redirecting unauthenticated visitors to `/admin/login` (admin auth & MFA completely preserved).
- `/account/login`, `/account/register`, and `/account/forgot-password` render cleanly and validate client inputs (e.g., password mismatch alert on `/account/register`).
- Storefront `/` renders the subtle `Account Sign In` header entry point (`aria-label="Account Sign In"`).

## 2. Pending Live Auth Lifecycle Tests (Awaiting Staging `apply_all.sql`)
Full end-to-end Supabase Auth email verification, password reset callback (`/account/auth/callback`), and CRM customer linking (`customer.account_linked` in `audit_logs`) await `eppddahwzrfeavsyxobz` provisioning.
