# Peak Bikes — Customer Security Acceptance 002C

**Document ID:** `PEAK_CUSTOMER_SECURITY_ACCEPTANCE_002C`  
**Target Staging Project:** `eppddahwzrfeavsyxobz`

---

## 1. Live Two-Customer RLS & IDOR Test Results (Real JWTs, Not `service_role`)

| Test | Level | Result |
| :--- | :--- | :--- |
| Customer A reads own profile | PostgREST (`authenticated` JWT) | **PASS** (1 row: Customer A) |
| Customer A reads Customer B profile | PostgREST (`authenticated` JWT) | **PASS** (0 rows returned) |
| Customer A updates permitted `first_name` | PostgREST (`authenticated` JWT) | **PASS** (`error: null`) |
| Customer A updates privileged `marketing_opt_in` | PostgREST (`authenticated` JWT) | **PASS — DENIED** (column privilege error) |
| Customer A reads own addresses / Customer B addresses | PostgREST (`authenticated` JWT) | **PASS** (own=1, B=0) |
| Customer A reads own orders / Customer B orders, items, docs | PostgREST (`authenticated` JWT) | **PASS** (own=1, B=0) |
| Customer A `GET /api/account/orders/<B_OrderId>` (IDOR) | Next.js API | **PASS — `404`** |
| Customer A `GET /api/account/documents/<B_DocId>` (IDOR) | Next.js API | **PASS — `403`** |
| Customer A `DELETE /api/account/addresses?id=<B_AddrId>` (IDOR) | Next.js API | **PASS — `404`** |
| Customer A `GET /api/admin/orders` | Next.js API | **PASS — `401`/`403`** |
| Customer A `GET /api/account/orders/<A_OrderId>` cost check | Next.js API | **PASS** (no `unit_cost_gbp` or cost value) |
| Private `customer-documents` public URL check | Supabase Storage HTTP | **PASS — Blocked (`>=400`)** |
| Private `customer-documents` 300s signed URL download | Supabase Storage HTTP | **PASS — `200`** |
| Unauthenticated `/api/account/*` & `/api/admin/orders` | Next.js API | **PASS — `401`** |
