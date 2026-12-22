# PEAK CD008 — Security & RLS Results
**Scope:** Creative Directive 008 — Peak Club Plus Member Benefits

## 1. Implemented Security Controls
- **Entitlement & Subscription Verification:** Server-side only (`getCustomerSessionContext` + `getCustomerEntitlementContext` + `hasCustomerBenefitEntitlement`). Client-submitted pricing, discount, shipping, or membership flags are ignored.
- **Cost & Margin Isolation:** `product_variants.cost_price_gbp` and `min_margin_pct` are evaluated exclusively inside `POST /api/checkout` and `src/lib/customer/benefits-rules.ts` and are never returned to customer responses or UI components.
- **Admin RBAC & Audit Logging:**
  - `GET /api/admin/peak-club/benefits` requires `customers:read`.
  - `PATCH /api/admin/peak-club/benefits` requires `settings:manage` and logs every rule, policy, SLA, and entitlement toggle to `audit_logs`.
- **Database RLS (`202612210021_peak_club_plus_benefits.sql`):**
  - `member_pricing_rules`, `member_delivery_policies`, `support_sla_config`: RLS enabled, admin read policies only (`marketing:read` / `settings:read` / `leads:read`).
  - `member_benefit_usages`: RLS enabled, customers may only `SELECT` rows where `customer_id = public.current_customer_id()`.

## 2. Verification Status
- **Locally tested:** Unit tests verify entitlement isolation, missing-cost blocking, margin floor clamping, and non-stacking rules. Playwright verifies unauthenticated rejection (`401`) on `/api/admin/peak-club/benefits` and absence of `cost_price_gbp` / `min_margin_pct` on storefront pages.
- **Blocked / Not Yet Applied to Staging:** Migration `0021` has not yet been applied to staging (`eppddahwzrfeavsyxobz`), so live staging RLS checks on the new `0021` tables await owner SQL Editor execution.
