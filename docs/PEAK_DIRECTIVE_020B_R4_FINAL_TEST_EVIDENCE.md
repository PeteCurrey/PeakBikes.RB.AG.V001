# PEAK DIRECTIVE 020B-R4 — FINAL POSTGRESQL 17 TEST EVIDENCE

**Project:** Peak Bikes  
**PostgreSQL Version:** `PostgreSQL 17.12 on aarch64-apple-darwin24.6.0, compiled by Apple clang version 17.0.0 (clang-1700.0.13.5), 64-bit`  

---

## Acceptance Suite Results (`All Passed`)

| Suite | Checks Run | Passed | Failed | Notes |
| :--- | :---: | :---: | :---: | :--- |
| **Migration Exec & Idempotency** | 2 | 2 | 0 | Clean run + immediate second run |
| **Catalog Index Preconditions** | 2 | 2 | 0 | Partial index & reversed composite rejected |
| **Collection Sync Trigger** | 14 | 14 | 0 | All INSERT, UPDATE, and rename scenarios |
| **Product Rename Role & RLS** | 2 | 2 | 0 | `service_role` succeeds; `products:write`-only blocked from collection |
| **Failure & Preservation Datasets** | 2 | 2 | 0 | Duplicate memberships abort; unmatched slug `NULL`; custom nav/alkota/home preserved |
| **RLS & Media FK Cascade** | 5 | 5 | 0 | `anon`, `authenticated` (0 perm / `cms:read` / `cms:write`), `ON DELETE SET NULL` & `CASCADE` |
| **Stage B Rollback** | 1 | 1 | 0 | Pre-adoption structural teardown preserves `navigation_menus` |
