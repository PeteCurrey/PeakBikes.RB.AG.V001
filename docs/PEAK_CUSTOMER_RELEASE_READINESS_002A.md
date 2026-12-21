# Peak Bikes — Customer Release Readiness 002A

**Document ID:** `PEAK_CUSTOMER_RELEASE_READINESS_002A`  
**Programme:** Peak Bikes Customer Experience Platform

---

## 1. Release Readiness Verdict: **CONDITIONAL HOLD (Pending Staging DB Bootstrap)**

- **Application Code, Security Controls, Unit Tests (66/66), TypeScript (0 errors), ESLint (0 errors/0 warnings on CD002), Production Build (81/81), and Playwright Unauthenticated/Visual QA (8/8):** **PASS.**
- **External Staging DB & Two-Customer Live RLS Verification:** **BLOCKED** solely because staging Supabase project `eppddahwzrfeavsyxobz` has not yet had `supabase/apply_all.sql` (`schema.sql` + `0001`–`0016`) executed in the Supabase Dashboard SQL Editor.

## 2. Mandatory Actions Before Production Release
1. Execute `supabase/apply_all.sql` on staging `eppddahwzrfeavsyxobz` and run the 4 verification SQL checks + two-customer RLS/IDOR tests.
2. Capture authenticated Playwright screenshots of `/account`, `/account/orders`, `/account/orders/[id]`, `/account/profile`, and `/account/addresses`.
3. Configure Stripe Test Mode keys (`STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`) and `CRON_SECRET` in staging.

## 3. Recommended Scope of Creative Directive 003
1. Complete authenticated two-customer live staging acceptance once `apply_all.sql` is applied.
2. Stage Migration `0017` (`support_ticket_messages`, `order_returns` customer-initiation fields, and customer RLS for returns/refunds/support).
3. Implement **Returns & Refunds** (`/account/returns`), **Support Centre** (`/account/support`, `/account/support/[id]`), and **Documents Centre** (`/account/documents`).
