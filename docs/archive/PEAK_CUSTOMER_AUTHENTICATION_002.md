# Peak Bikes — Customer Authentication & Identity Linking 002

**Document ID:** `PEAK_CUSTOMER_AUTHENTICATION_002`  
**Files:** `src/lib/customer/auth.ts`, `src/lib/customer/validation.ts`, `src/proxy.ts`, `src/app/(account)/account/auth/callback/route.ts`

---

## 1. Architecture & Session Enforcement
- Uses existing `@supabase/ssr` HTTP-only cookie clients (`createSupabaseServerClient`, `createSupabaseBrowserClient`).
- `src/proxy.ts` refreshes session cookies and blocks unauthenticated access to `/account/*` (redirecting to `/account/login?next=...`) and `/api/account/*` (returning `401`). Public auth routes (`/account/login`, `/account/register`, `/account/forgot-password`, `/account/reset-password`, `/account/auth/callback`) remain accessible.
- `requireCustomerSession()` (`src/lib/customer/auth.ts`) always calls `supabase.auth.getUser()` (never `getSession()` alone), verifies `email_confirmed_at`, and resolves the customer's `public.customers` profile.
- Admin routes (`/admin/*`, `/api/admin/*`) remain strictly governed by `requireAdminSession()` and `admin_users` + TOTP `aal2` MFA.

## 2. Verified-Email Customer Account Linking
When a customer signs in, `resolveVerifiedCustomerLinkAction()` enforces:
1. **Unverified Email Rejection:** If `email_confirmed_at` is null, returns `email_unverified` (`403`) — **never** links to an existing CRM/order customer record.
2. **Existing Link Fast-Path:** If `customers.auth_user_id = user.id`, returns the linked profile immediately (syncing verified email changes if needed).
3. **Single Unlinked CRM Match:** If exactly one `customers` row matches the verified lowercase email and has `auth_user_id IS NULL`, atomically sets `auth_user_id = user.id`, `email_verified_at = user.email_confirmed_at`, and records `customer.account_linked` in `audit_logs`.
4. **Conflict & Duplicate Protection:** If the matching row already belongs to another `auth_user_id` (`conflict_claimed`) or multiple rows share the email (`ambiguous_duplicate`), linking is blocked, logged to `audit_logs` (`customer.account_link_blocked`), and returns `403 account_conflict`.
5. **New Customer Creation:** If no match exists, creates a new `customers` row with `marketing_opt_in: false`.
