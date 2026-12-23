# Peak Bikes — Customer Staging Acceptance 002A

**Document ID:** `PEAK_CUSTOMER_STAGING_ACCEPTANCE_002A`  
**Target Staging Project:** `eppddahwzrfeavsyxobz`

---

## 1. Live Staging Inspection Result

| Check | Result |
| :--- | :--- |
| **Target Project** | `eppddahwzrfeavsyxobz` (`.env.local`) |
| **Database Tables (`public.*`)** | **Unprovisioned (`0` tables):** `customers`, `customer_addresses`, `orders`, `order_items`, `order_fulfilments`, `order_documents` all return `Could not find the table 'public.<table>' in the schema cache`. |
| **Storage Buckets** | `product-media (public=true)`, `documents (public=true)`, `brand-assets (public=true)` exist. `customer-documents (public=false)` is not yet created. |
| **Required Migration Sequence** | `supabase/schema.sql` + `0001`–`0016` (consolidated in `supabase/apply_all.sql`, 3,100+ lines). |

## 2. Exact Staging Provisioning Procedure (Owner Action Required)

Because `psql` / `SUPABASE_DB_URL` are not configured locally and the local CLI session lacks org permissions on `eppddahwzrfeavsyxobz`, the project owner must execute the one-time bootstrap:
1. Open **Supabase Dashboard** → Project `eppddahwzrfeavsyxobz` → **SQL Editor**.
2. Paste the entire contents of `supabase/apply_all.sql` (covers `schema.sql` and migrations `0001`–`0016`) and click **Run**.
3. Run the 4 verification queries in `PEAK_STAGING_SECURITY_VERIFICATION_001B.md` plus `select table_name from information_schema.tables where table_schema = 'public' and table_name = 'customer_addresses';`.
4. Ensure **Email Confirmation** is enabled in Supabase Auth → Providers → Email.
