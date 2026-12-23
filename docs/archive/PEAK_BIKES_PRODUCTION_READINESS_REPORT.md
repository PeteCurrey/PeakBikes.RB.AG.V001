# Peak Bikes — Production Readiness Report & Deployment Checklist

**Date:** 2026-12-21  
**Build Status:** `npx tsc --noEmit` (0 errors) · `npx next build --webpack` (70/70 routes compiled)  
**Unit & E2E Domain Tests:** 49/49 passing across 10 module suites (`permissions`, `catalogue`, `inventory`, `orders`, `crm`, `cms`, `marketing`, `analytics`, `integrations`, `e2e-commerce`)

---

## 1. Honest Readiness Separation

### A. Locally Implemented
- Full Next.js 16 `(storefront)` and `(admin)` route group separation (`src/app/(storefront)` vs `src/app/(admin)`), zero storefront provider leakage into `/admin`.
- All 7 admin navigation sections (`OVERVIEW`, `COMMERCE`, `CUSTOMERS`, `WEBSITE`, `GROWTH`, `INTELLIGENCE`, `CONFIGURATION`), collapsible sidebar, persistent top bar, `⌘K` global search, quick-create menu, and Avorria Nocturne theme.
- Interactive operational UIs:
  - Products Catalogue (`ProductsManager`), 5-tab Product Editor (`ProductEditor`), CSV import/export, Categories, Brands.
  - Inventory Dashboard (`InventoryDashboard` + stock movement modal), Suppliers (`SuppliersManager`), Purchase Orders (`PurchaseOrdersManager` — create, submit, partial/full receive, cancel).
  - Orders & Fulfilment (`OrdersManager` — search/filter, partial/full dispatch with carrier/tracking, printable picking slip, cancel), Returns & Refunds (`ReturnsManager` — disposition `restock`/`damaged`/`quarantined` + refund initiation).
  - CRM Leads Pipeline (`LeadsManager` — stage transitions, assignment, tasks, comms, quotation builder), Reviews Moderation (`ReviewsModerationList`), Customers, Enquiries, Support.
  - CMS Pages & Block Builder (`CmsPagesEditor` — desktop/mobile preview, revisions, restore), Authenticated `noindex` Preview (`/admin/website/preview/[id]`), SEO Centre, Redirects, Dynamic Sitemap.
  - Discounts (`DiscountsManager`), Campaigns (`MarketingManager`), BI Analytics Suite (`/admin/analytics/*`), Integrations & Webhooks (`/admin/configuration/integrations`).
- Consolidated Vercel Hobby daily cron orchestrator (`/api/internal/cron/orchestrator` scheduled at `0 3 * * *` in `vercel.json`; supports more frequent invocation via external scheduler with `CRON_SECRET`).

### B. Unit-Tested (49/49 Passing)
- `permissions.test.ts` (4/4): 8 system roles, permission boundaries, mandatory `aal2` MFA policy + per-user overrides.
- `catalogue.test.ts` (3/3): CSV row/field validation, non-destructive partial CSV updates, cycling product types/specs.
- `inventory.test.ts` (10/10): Receipts, reservations, simulated concurrent reservation on final unit, cancellations, negative/reserved guards, damaged/quarantined exclusion, partial PO transitions, stocktake variance, return dispositions, RBAC.
- `orders.test.ts` (5/5): UK VAT, configurable shipping rules, partial/full fulfilment, refund ceiling, `orders:fulfil` vs `orders:refund` RBAC.
- `crm.test.ts` (8/8): Email normalisation, concurrent enquiry deduplication, no auto-marketing opt-in, won/lost reasons, lead assignment, quote math, consent grant/withdrawal, RBAC.
- `cms.test.ts` (5/5): Draft/scheduled/published schemas, XSS sanitisation, redirect loop prevention, SEO health & duplicate detection, JSON-LD, RBAC.
- `marketing.test.ts` (8/8): Exclusions, stacking, expiry, customer segments, concurrent redemption limit, consent enforcement, `reserved -> redeemed / released` lifecycle, combined stock+discount+delayed-payment reconciliation.
- `analytics.test.ts` (3/3): Reconciled revenue, confirmed refunds, VAT, shipping, net COGS (with return credits), missing-cost flagging, period delta.
- `integrations.test.ts` (2/2): Credential check without secret exposure, `settings:read` vs `settings:manage` RBAC.
- `e2e-commerce.test.ts` (1/1): Full enquiry → lead → discount → checkout → reservation → fulfilment → damaged return → partial refund → BI reconciliation flow.

### C. HTTP Route QA Smoke-Tested (Local `next start`)
- Verified public storefront routes (`/`, `/bikes`, `/bikes/full-suspension`, `/brands`, `/clothing`, `/components`, `/helmets`, `/products/enduro-carbon-pro-29`, `/robots.txt`, `/sitemap.xml`) and `/admin/login` return HTTP `200`, while protected `/admin/*` pages redirect (`307`) to `/admin/login` and `/api/admin/*` + `/api/internal/cron/orchestrator` return `401 Unauthorized` when unauthenticated.

### D. Awaiting Live Supabase Verification
- `supabase/apply_all.sql` (base `schema.sql` + migrations `0001`–`0014`, 2,840 lines) is staged locally and **not yet applied** to the live Supabase project (`eppddahwzrfeavsyxobz`).
- Storage buckets (`product-media`, `documents`, `brand-assets`) are already created in Supabase (`200 OK`).
- Live Postgres RPC concurrency (`FOR UPDATE`), RLS enforcement, and `npm run seed:supabase` execution remain to be verified once `apply_all.sql` is executed.

### E. Awaiting External Integration Credentials
- **Stripe:** `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` (webhook HMAC verification implemented in `src/lib/payments/stripe-webhook.ts`).
- **Email:** `RESEND_API_KEY` (automation queue & consent gate implemented; delivery deferred until key is added).
- **Google & Shipping:** `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `GOOGLE_PAGESPEED_API_KEY`, GSC/Merchant Center/Carrier API keys.
- **Scheduler Secret:** `CRON_SECRET` in Vercel environment variables.

### F. Outstanding Production Blockers (Must Complete Before Go-Live)
1. Apply `supabase/apply_all.sql` in Supabase SQL Editor and run `npm run seed:supabase`.
2. Provision the initial Owner account in `auth.users` + `public.admin_users` + `admin_user_roles`, sign in, and complete TOTP MFA (`aal2`) enrolment.
3. Configure `CRON_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `RESEND_API_KEY` in Vercel / `.env.local`.
4. Run live end-to-end acceptance tests (checkout → Stripe test webhook → fulfilment → return → refund → BI reconciliation) against the live Supabase + Stripe test environment.

---

## 2. `SECURITY DEFINER` Functions & Permissions Inventory

All `SECURITY DEFINER` functions across migrations `0001`–`0014` use `SET search_path = ''` and explicit `public.` schema qualification:

| Function | Purpose | Search Path | Allowed `EXECUTE` Roles |
| :--- | :--- | :--- | :--- |
| `public.admin_requires_mfa(uuid)` | Checks per-user or role MFA requirement | `''` | `authenticated`, `service_role` |
| `public.is_verified_admin()` | Enforces active admin + `aal2` when required | `''` | `authenticated`, `service_role` |
| `public.admin_has_permission(text)` | Checks RBAC permission for verified admin | `''` | `authenticated`, `service_role` |
| `public.adjust_inventory_stock(...)` | Atomic stock adjustment + movement ledger | `''` | `service_role` only |
| `public.reserve_variant_stock(...)` | Idempotent `FOR UPDATE` variant reservation | `''` | `service_role` only |
| `public.release_variant_stock(...)` | Idempotent `FOR UPDATE` reservation release | `''` | `service_role` only |
| `public.reserve_order_stock(...)` | Single-transaction deterministic basket reserve | `''` | `service_role` only |
| `public.release_expired_order_reservations(int)` | Expires unpaid orders + releases stock/discounts | `''` | `service_role` only |
| `public.cancel_purchase_order(uuid, uuid)` | Cancels PO + clears outstanding `incoming` | `''` | `service_role` only |
| `public.link_unverified_enquiry_customer(...)` | Links enquiry email without overwriting PII | `''` | `service_role` only |
| `public.upsert_verified_customer(...)` | Verified admin/checkout customer upsert | `''` | `service_role` only |
| `public.process_scheduled_cms_publications()` | Publishes due scheduled CMS pages | `''` | `service_role` only |
| `public.reserve_discount_atomic(...)` | Atomic discount reservation + usage increment | `''` | `service_role` only |
| `public.confirm_discount_redemption(uuid)` | Confirms reserved discount on payment success | `''` | `service_role` only |
| `public.release_discount_reservation(uuid)` | Releases reserved discount on failure/expiry | `''` | `service_role` only |
| `public.claim_pending_automations(int)` | `SKIP LOCKED` job claiming for automation queue | `''` | `service_role` only |

*(Note: `public.redeem_discount_atomic` from migration `0010` is dropped in migration `0014`.)*

---

## 3. Controlled Deployment Checklist

1. **Migration History Decision:** Choose **either** SQL Editor (`supabase/apply_all.sql` in one pass) **or** `supabase db push` (`supabase/migrations/202612210001` through `0014`). Do not mix both without syncing `supabase_migrations.schema_migrations`.
2. **Verify Storage Buckets:** Confirm `product-media`, `documents`, and `brand-assets` exist as public buckets in Supabase Storage; keep any future private admin/supplier document buckets set to `public: false`.
3. **Seed Initial Catalogue & Inventory:** Run `npm run seed:supabase`.
4. **Bootstrap Owner & MFA:** Follow `supabase/migrations/README.md` to insert the Owner into `public.admin_users` and `public.admin_user_roles`, then sign in at `/admin/login` and complete `/admin/mfa/enroll` (`aal2`).
5. **Verify RLS & Environment Variables:** Confirm `.env.local` / Vercel env vars include `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`, and Stripe/Resend keys before go-live.
