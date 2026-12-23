# Peak Bikes — Customer Security, RLS & Storage Audit (001)

**Document ID:** `PEAK_CUSTOMER_SECURITY_AUDIT_001`  
**Programme:** Peak Bikes Customer Experience Platform — Creative Directive 001  
**Scope:** Authentication, Authorisation, RLS, `SECURITY DEFINER` RPCs, Storage Permissions, and Customer PII Protection

---

## 1. Critical Security Findings in Current Codebase

| Severity | Finding | Location | Required Remediation |
| :--- | :--- | :--- | :--- |
| **CRITICAL** | **Stripe Webhook Signature Not Cryptographically Verified:** `signatureVerified = Boolean(webhookSecret && sigHeader)` only checks whether the `stripe-signature` header is *present*, not whether the HMAC signature is valid. Any request with a non-empty `stripe-signature` header can forge `payment_succeeded` events! | `src/app/api/webhooks/payments/route.ts:17-23` | Replace presence check with official `stripe.webhooks.constructEvent(rawBody, sigHeader, webhookSecret)` using raw request text before JSON parsing. |
| **HIGH** | **Public `product_variants` RLS Exposes `cost_price_gbp`:** Migration `0003` creates `"Public read active variants"` (`for select using (is_active = true ...)`), which allows anonymous PostgREST queries to read `cost_price_gbp` (wholesale cost) on all active variants. | `supabase/migrations/202612210003_catalogue_merchandising.sql:156-157` | Revoke `SELECT (cost_price_gbp)` from `anon` and `authenticated` roles, or expose public variant data through a restricted view / explicit column grants. |
| **HIGH** | **Private Documents Risk in `documents` Bucket:** `api/admin/media/upload/route.ts` calls `db.storage.from(bucket).getPublicUrl(path)` for `documents`, and `README.md` notes `documents` is public-read. Customer invoices, receipts, and quotes must NEVER be placed in a public bucket. | `src/app/api/admin/media/upload/route.ts:22-54` | Create a separate **private** bucket (`customer-documents`, `public: false`) with RLS (`auth.uid()` folder/owner check) and serve via short-lived server-generated `createSignedUrl()`. |
| **MEDIUM** | **Guest-to-Account Email Takeover Risk:** `orders` and `customers` currently match by `email` without `auth.uid()`. If a user registers with an email that already has guest orders/enquiries, auto-linking without email verification would expose prior order history to an unverified claimant. | `src/app/api/checkout/route.ts:74-88`, `0006` | Only bind `customers.auth_user_id = auth.uid()` **after** Supabase Auth confirms `email_confirmed_at IS NOT NULL` (verified email ownership). |
| **MEDIUM** | **In-Memory Rate Limiter on `/api/inquiries`:** `ipBuckets` `Map` resets on every serverless cold start and is not shared across Vercel instances. | `src/app/api/inquiries/route.ts:4-19` | Move rate limiting to Upstash Redis / Vercel WAF rate limiting before high-traffic customer endpoints (`/api/account/support`, `/api/account/returns`) go live. |
| **LOW** | **`order_items.unit_cost_gbp` Exposure Risk:** If customer RLS is added directly on `order_items`, `unit_cost_gbp` (COGS) would be readable by customers unless column-restricted or omitted via a customer-safe view/API projection. | `supabase/migrations/202612210005_orders_payments_fulfilment_returns.sql:257` | Revoke `SELECT (unit_cost_gbp)` from `authenticated` / `anon`, or serve customer order items via a `customer_order_items` view / server-side projection. |

---

## 2. Authentication & Route Isolation Architecture

### 2.1 Customer vs. Admin Separation
- **Admin Routes (`/admin/*`, `/api/admin/*`):** Protected by `src/proxy.ts` + `requireAdminSession(permission)` (`src/lib/admin/auth.ts`), which verifies `admin_users.is_active = true`, role permissions, and TOTP `aal2` MFA for privileged roles.
- **Customer Routes (`/account/*`, `/api/account/*`):** Must use a **separate** `requireCustomerSession()` helper (`src/lib/customer/auth.ts`) that:
  1. Calls `supabase.auth.getUser()` (never `getSession()` alone, which does not re-validate JWTs with Auth server).
  2. Resolves `public.customers` where `auth_user_id = user.id`.
  3. **Never** grants admin privileges, even if the user happens to have an `admin_users` row (and vice versa: an `admin_users` row does not grant customer data access without a customer profile).
- **Proxy Enforcement (`src/proxy.ts`):** Extend `proxy.ts` matcher to cover `/account/:path*` and `/api/account/:path*`. Unauthenticated requests to `/account/*` redirect to `/account/login?next=...`; `/api/account/*` returns `401 Unauthorized`.

---

## 3. Row Level Security (RLS) Evaluation

### 3.1 Proposed Customer Helper Function
```sql
create or replace function public.current_customer_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.customers where auth_user_id = auth.uid() limit 1;
$$;
```
- **Hardening:** `SET search_path = ''`, explicit `public.customers` qualification, `STABLE` for query planner caching, `REVOKE ALL FROM PUBLIC`, `GRANT EXECUTE TO authenticated`.

### 3.2 Customer RLS Policy Matrix (Required for Directive 002+)

| Table | `SELECT` Policy | `INSERT` Policy | `UPDATE` / `DELETE` Policy |
| :--- | :--- | :--- | :--- |
| `customers` | `auth_user_id = auth.uid()` | Server-only (`service_role` on verified signup) | `auth_user_id = auth.uid()` (restricted columns: `first_name`, `last_name`, `phone`, `preferred_units`) |
| `customer_addresses` | `customer_id = public.current_customer_id()` | `customer_id = public.current_customer_id()` | `customer_id = public.current_customer_id()` |
| `orders` | `customer_id = public.current_customer_id()` | `service_role` only (`/api/checkout`) | None for customers (immutable) |
| `order_items` | `exists (select 1 from public.orders o where o.id = order_id and o.customer_id = public.current_customer_id())` *(with `unit_cost_gbp` revoked)* | `service_role` only | None |
| `order_fulfilments` & `order_fulfilment_items` | `exists (select 1 from public.orders o where o.id = order_id and o.customer_id = public.current_customer_id())` | `service_role` only | None |
| `order_returns` & `order_return_items` | `exists (select 1 from public.orders o where o.id = order_id and o.customer_id = public.current_customer_id())` | Server Route Handler (`service_role`) after eligibility validation | None |
| `order_refunds` | `exists (select 1 from public.orders o where o.id = order_id and o.customer_id = public.current_customer_id())` | `service_role` only | None |
| `support_tickets` | `customer_id = public.current_customer_id()` | `customer_id = public.current_customer_id()` | None (status managed by staff) |
| `support_ticket_messages` | `is_internal_note = false and exists (select 1 from public.support_tickets t where t.id = ticket_id and t.customer_id = public.current_customer_id())` | `sender_type = 'customer'` & owns ticket | None (append-only) |
| `customer_bikes`, `customer_garage_items`, `bike_maintenance_logs`, `saved_items`, `customer_builds`, `customer_build_items` | `customer_id = public.current_customer_id()` (or via parent `build_id`) | `customer_id = public.current_customer_id()` | `customer_id = public.current_customer_id()` |
| `customer_consents` | `customer_id = public.current_customer_id()` | `customer_id = public.current_customer_id()` | None (append-only consent ledger) |
| `customer_privacy_requests` | `customer_id = public.current_customer_id()` | `customer_id = public.current_customer_id()` | None |
| `order_documents` | `customer_id = public.current_customer_id()` | `service_role` only | None |

---

## 4. `SECURITY DEFINER` Functions Audit (PROMPT 009 / Migration `0012`)

Migration `0012` hardened 9 `SECURITY DEFINER` functions with `SET search_path = ''` and explicit schema qualification (`admin_requires_mfa`, `is_verified_admin`, `admin_has_permission`, `link_unverified_enquiry_customer`, `upsert_verified_customer`, `process_scheduled_cms_publications`, `confirm_discount_redemption`, `release_discount_reservation`, `claim_pending_automations`).

**Remaining `SECURITY DEFINER` Functions Requiring `SET search_path = ''` Verification:**
- `adjust_inventory_stock`, `reserve_variant_stock`, `release_variant_stock`, `cancel_purchase_order` (`0004`/`0005` — currently use `set search_path = public` rather than `''`).
- `reserve_order_stock`, `release_expired_order_reservations` (`0006` — currently use `set search_path = public`).
- `redeem_discount_atomic`, `reserve_discount_atomic` (`0010`/`0011` — verify `search_path = ''` and `REVOKE ALL FROM PUBLIC, anon, authenticated`).

All privileged stock, discount, and customer-upsert RPCs are correctly restricted to `service_role` (`REVOKE ALL ... FROM public, anon, authenticated`). **Never** grant `EXECUTE` on these RPCs to `authenticated` when building customer dashboard routes; instead, invoke them from validated Next.js Route Handlers using `createSupabaseServiceClient()` after `requireCustomerSession()`.
