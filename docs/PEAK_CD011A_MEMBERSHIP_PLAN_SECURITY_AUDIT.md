# PEAK CD011A — Membership Plan Security Audit
**Staging Plans:** `peak_club_plus_monthly` (£7.99/mo), `peak_club_plus_annual` (£79.00/yr), `is_public = false`, `is_active = true`, `stripe_price_id = null`

## 1. Call Sites Audited & Hardened
- `canCustomerAccessMembershipPlan()` in `src/lib/customer/entitlement-rules.ts` is now enforced at **every** customer-facing `membership_plans` endpoint and page:
  1. `POST /api/account/peak-club/checkout` (`403 plan_not_public` for non-allowlisted or production private plans).
  2. `GET /api/account/peak-club/subscription` (filters returned `plans` list so private plans are not discoverable by non-allowlisted customers).
  3. `PATCH /api/account/peak-club/subscription` (`change_plan` action rejects switching to a private plan with `403 plan_not_public`).
  4. `src/app/(account)/account/(protected)/peak-club/upgrade/page.tsx` (filters visible plans server-side).
- **Email & Allowlist Normalisation:** `customerEmail` and `PEAK_CLUB_TEST_ALLOWLIST_EMAILS` are trimmed, lowercased, and empty/malformed entries are filtered out (failing closed on empty/whitespace emails).
- **Production Safety:** `VERCEL_ENV === 'production'` always denies `is_public = false` plans regardless of `PEAK_CLUB_TEST_ALLOWLIST_EMAILS`.
- **Unit Verification:** **Verified and passed** (`membership-security-011a.test.ts`).
