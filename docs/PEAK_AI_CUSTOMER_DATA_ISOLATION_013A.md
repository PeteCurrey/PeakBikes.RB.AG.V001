# PEAK AI CUSTOMER DATA ISOLATION — 013A

## 1. Live Staging Customer Isolation (`eppddahwzrfeavsyxobz`)
- **Saved Bike Builds (`ai_bike_builds`):** Verified live that Customer 1 (`c1`) can create and read their own build, while Customer 2 (`c2`) receives `0` rows on `SELECT`/`UPDATE` against `c1`'s build and is rejected by RLS when attempting to insert with `customer_auth_user_id = c1`.
- **Governance Telemetry (`ai_assistant_events`, `ai_security_events`, `ai_compatibility_events`):** Verified `anon` and customers receive `0` rows.
- **API Route Isolation (`/api/builder/builds`, `/api/pricing/vat-permission`, `/api/admin/settings/compatibility`):**
  - `/api/builder/builds` scopes `GET` and `POST` strictly to `requireCustomerSession().customer.authUserId`.
  - `/api/pricing/vat-permission` derives `canToggleVat` server-side from verified admin/customer records, never from client input.
  - `/api/admin/settings/compatibility` returns `401`/`403` to unauthenticated callers (verified in Playwright).
