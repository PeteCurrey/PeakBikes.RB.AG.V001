# PEAK CD008A — Release Gate Status
**Directive:** Supplementary Creative Directive 008A  
**Staging Project:** `eppddahwzrfeavsyxobz` (`eu-west-1`)  
**Acceptance Decision:** **B. STAGING ACCEPTED WITH RESTRICTIONS**

## 1. What Is Verified on Staging
- Migration `202612210021_peak_club_plus_benefits.sql` is applied and verified on staging `eppddahwzrfeavsyxobz`.
- All new entitlements (`member_product_pricing`, `enhanced_delivery`, `priority_support`), pricing rules, delivery policies, and SLA configs exist with safe inactive defaults (`false`).
- Live two-customer and `anon` RLS isolation tests passed on `member_benefit_usages`, `member_pricing_rules`, `member_delivery_policies`, `support_sla_config`, and `product_variants.cost_price_gbp`.
- Authenticated customer UI (`/account/peak-club`, `/account/support`) and admin API RBAC (`403` for customers) passed against staging.
- `tsc --noEmit`, `93/93` unit tests, `next build --webpack`, and `11/11` Playwright tests (`benefits-008.spec.ts` + `customer-dashboard.spec.ts`) passed.

## 2. Restrictions & Outstanding Blockers
1. **CD007A Stripe Test-Mode Gate Blocked:** `.env.local` still contains live-mode Stripe credentials (`rk_live_` / `pk_live_`) and staging `membership_plans.stripe_price_id` is `null`. Paid membership sales (`is_public = false`) and live Plus checkout remain **disabled**.
2. **Repo-wide `npm run lint`:** `44` pre-existing lint errors remain in unrelated legacy files outside CD008; all CD008 files pass `eslint` with 0 errors and 0 warnings.
3. **Supabase CLI Login:** `supabase projects list` is unauthenticated locally (`AccessTokenRequiredError`), so Dashboard Security Advisor UI was not run via CLI.

## 3. Required Next Decision
- Provide Stripe **test-mode** keys (`sk_test_...`, `pk_test_...`, `whsec_...`) in `.env.local` and complete CD007A subscription lifecycle verification before enabling any Peak Club Plus plans or benefits.
