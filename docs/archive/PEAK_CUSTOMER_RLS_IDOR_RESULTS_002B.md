# Peak Bikes — Customer RLS & IDOR Results 002B

**Document ID:** `PEAK_CUSTOMER_RLS_IDOR_RESULTS_002B`  
**Status:** `HTTP Unauthenticated Boundary Verified; Two-Customer Live DB Tests Blocked on Staging Bootstrap`

---

## 1. Externally Verified HTTP Authorisation (Playwright against `next start`)
- `GET /api/account/orders` (unauthenticated) → `401`
- `GET /api/account/profile` (unauthenticated) → `401`
- `GET /api/account/addresses` (unauthenticated) → `401`
- `GET /api/account/consents` (unauthenticated) → `401`
- `GET /api/account/privacy` (unauthenticated) → `401`
- `GET /api/admin/orders` (unauthenticated) → `401`

## 2. Two-Customer Isolation & IDOR Test Matrix (Pending Staging `apply_all.sql`)
Because `eppddahwzrfeavsyxobz` has `0` public tables, live `Customer A` vs `Customer B` JWT queries could not be executed. Local deterministic unit tests (`customer-002.test.ts` & `security-001a.test.ts`, `66/66` pass) verify:
- Unverified email rejection (`reject_unverified`).
- Cross-user customer record takeover prevention (`conflict_claimed`).
- Ambiguous duplicate email blocking (`ambiguous_duplicate`).
- Cross-customer document ownership rejection (`assertCustomerOwnsDocument`).

Once `apply_all.sql` is applied to `eppddahwzrfeavsyxobz`, execute all 15 tests in Section 7.1 of Directive 002B using real `Customer A` and `Customer B` authenticated JWTs (never `service_role`).
