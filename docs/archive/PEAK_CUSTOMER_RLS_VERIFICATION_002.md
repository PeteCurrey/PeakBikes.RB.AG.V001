# Peak Bikes — Customer RLS & Security Verification 002

**Document ID:** `PEAK_CUSTOMER_RLS_VERIFICATION_002`  
**Migration:** `supabase/migrations/202612210016_customer_dashboard_foundation.sql`

---

## 1. Migration `0016` Security Controls
1. **`public.current_customer_id()`:** `SECURITY DEFINER`, `SET search_path = ''`, `STABLE`, `REVOKE ALL FROM public, anon`, `GRANT EXECUTE TO authenticated, service_role`.
2. **Column-Level Update Restriction on `public.customers`:** `REVOKE UPDATE` from `anon, authenticated`; `GRANT UPDATE (first_name, last_name, phone, preferred_units, updated_at) ON public.customers TO authenticated`. Prevents customers from mutating `auth_user_id`, `email`, `tags`, or `marketing_opt_in` directly.
3. **Customer RLS Policies Added:**
   - `customers`: `"Customer read own profile"`, `"Customer update own profile"` (`auth_user_id = auth.uid()`).
   - `customer_addresses`: `"Customer manage own addresses"` (`customer_id = public.current_customer_id()`).
   - `orders`, `order_items`, `order_fulfilments`, `order_fulfilment_items`, `order_documents`, `customer_consents`, `customer_privacy_requests`: all scoped to `public.current_customer_id()`.
   - `order_payments`: **no customer RLS** (prevents `raw_payload` exposure).
   - `order_items.unit_cost_gbp`: remains revoked via Migration `0015`.

## 2. Verification Status
- **Local Unit & Logic Verification (PASS):** Verified in `customer-002.test.ts` (unverified-email rejection, takeover/IDOR conflict blocking, duplicate blocking, cross-customer document ownership assertion, UK postcode validation).
- **Live Staging DB Verification (BLOCKED):** Staging project `eppddahwzrfeavsyxobz` still has `0` public tables (`apply_all.sql` covering `0001`–`0016` has not yet been executed in the Supabase Dashboard SQL Editor). Live two-customer Postgres RLS testing (`Customer A` vs `Customer B`) must be run immediately after applying `apply_all.sql`.
