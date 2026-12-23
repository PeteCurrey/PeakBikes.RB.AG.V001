# Peak Bikes — Customer RLS Live Tests 002A

**Document ID:** `PEAK_CUSTOMER_RLS_LIVE_TESTS_002A`  
**Target Staging Project:** `eppddahwzrfeavsyxobz`

---

## 1. Live Database & Two-Customer Test Status
- **Status:** **BLOCKED ON STAGING BOOTSTRAP** — `eppddahwzrfeavsyxobz` currently has `0` public tables (`customers`, `orders`, `customer_addresses` do not exist yet).
- **HTTP Unauthenticated Boundary (Externally Verified via Playwright against `next start`):**
  - `GET /api/account/orders` → `401`
  - `GET /api/account/profile` → `401`
  - `GET /api/account/addresses` → `401`
  - `GET /api/account/consents` → `401`
  - `GET /api/account/privacy` → `401`
  - `GET /api/admin/orders` → `401`
- **Local Logic & Isolation Tests (Verified — 66/66 Pass):**
  - Unverified email rejection, Customer A vs Customer B takeover (`conflict_claimed`), duplicate blocking (`ambiguous_duplicate`), and cross-customer document ownership (`assertCustomerOwnsDocument`) all verified in `customer-002.test.ts` and `security-001a.test.ts`.

## 2. Two-Customer Live Acceptance Matrix (Ready to Execute Once `apply_all.sql` Runs)
Once `apply_all.sql` is applied to `eppddahwzrfeavsyxobz`, create `Customer A` and `Customer B` via Supabase Auth Admin API and verify:
1. Customer A `GET /api/account/profile` returns Customer A only; Customer B returns Customer B only.
2. Customer A `GET /api/account/orders/<CustomerB_OrderId>` returns `404` (IDOR blocked).
3. Customer A `GET /api/account/documents/<CustomerB_DocId>` returns `403`.
4. Direct PostgREST `authenticated` query to `customer_addresses`, `orders`, `order_items` returns only the caller's rows, and `unit_cost_gbp` / `cost_price_gbp` remain inaccessible.
