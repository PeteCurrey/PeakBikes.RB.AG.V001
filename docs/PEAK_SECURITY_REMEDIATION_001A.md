# Peak Bikes — Security Remediation 001A Summary

**Document ID:** `PEAK_SECURITY_REMEDIATION_001A`  
**Programme:** Peak Bikes Customer Experience Platform — Creative Directive 001A  
**Scope:** Remediation of Critical & High-Priority Findings from `PEAK_CUSTOMER_SECURITY_AUDIT_001.md`

---

## 1. Remediation Overview

| Original Finding | Severity | Remediation Implemented | Status |
| :--- | :--- | :--- | :--- |
| **Stripe webhook signature not cryptographically verified** (`src/app/api/webhooks/payments/route.ts`) | **CRITICAL** | Installed `stripe` SDK; implemented `verifyAndParseStripeWebhook()` using `stripe.webhooks.constructEvent(rawBody, sigHeader, secret)` on unmodified `req.text()`, fail-closed on missing `STRIPE_WEBHOOK_SECRET`, and `payment_intent_id` order matching. | **Resolved (Code + Unit Tests); Awaiting Live Stripe Test Webhook** |
| **Wholesale `cost_price_gbp` / `unit_cost_gbp` exposed via `anon` / `authenticated` RLS** (`0003`, `0005`) | **HIGH** | Created Migration `0014` (`202612210014_security_remediation_001a.sql`) revoking table-level `SELECT` on `product_variants` and `order_items` from `anon`/`authenticated`, granting column-level `SELECT` excluding `cost_price_gbp` and `unit_cost_gbp`, and revoking `anon` access to supplier/PO cost tables. | **Implemented Locally; Pending Migration Application to Target Supabase** |
| **Private customer documents risked exposure in public `documents` bucket** (`api/admin/media/upload/route.ts`) | **HIGH** | Added `customer-documents` (`public: false`) bucket + `order_documents` table + `storage.objects` RLS in Migration `0014`. Built `src/lib/storage/customer-documents.ts` and `src/app/api/admin/documents/route.ts` with MIME/size/path-traversal validation and 300s signed URLs (`createSignedUrl`). | **Implemented Locally; Pending Migration Application to Target Supabase** |
| **Target Supabase schema readiness unverified** | **HIGH** | Audited target Supabase project configured in `.env.local`. Confirmed `product-media`, `documents`, and `brand-assets` buckets exist, **but `public.*` tables (`0001`–`0014`) have not yet been applied** (`Could not find the table ... in the schema cache`). | **Verified & Documented (`PEAK_SUPABASE_DEPLOYMENT_READINESS_001A.md`)** |
| **Next.js 16 `next lint` failure** | **MEDIUM** | Installed `eslint` & `eslint-config-next`, added `eslint.config.mjs`, updated `package.json` `"lint": "eslint ."`. Uncovered upstream `typescript-eslint` incompatibility with `typescript@7.0.2` (documented without downgrading TS). | **Configured; Blocked Upstream by `typescript@7.0.2`** |

---

## 2. Files Added & Modified

- **New:** `src/lib/payments/stripe-webhook.ts` — Cryptographic Stripe signature verification & event mapping.
- **Modified:** `src/app/api/webhooks/payments/route.ts` — Uses `await req.text()` + `verifyAndParseStripeWebhook()`, logs failures without secrets, validates `payment_intent_id` against `order`, updates `webhook_events` status (`received` → `processed`/`duplicate`/`failed`).
- **Modified:** `src/lib/admin/orders.ts` — Exports `PaymentWebhookPayload` type.
- **New:** `src/lib/storage/customer-documents.ts` — Private bucket constants, MIME/size/filename validation, path builder, and `assertCustomerOwnsDocument()`.
- **New:** `src/app/api/admin/documents/route.ts` — Admin-authenticated private document upload (`orders:fulfil`) and signed URL generation (`orders:read`, 300s TTL, `Cache-Control: private, no-store`).
- **New:** `supabase/migrations/202612210014_security_remediation_001a.sql` & **Modified:** `supabase/apply_all.sql` — Cost-price column-level privileges + `customer-documents` private bucket + `order_documents` table & RLS.
- **New:** `eslint.config.mjs` & **Modified:** `package.json` / `package-lock.json` — Installed `stripe`, `eslint`, `eslint-config-next`.
- **New:** `src/lib/admin/__tests__/security-001a.test.ts` — 9 automated regression tests covering Stripe signatures, private documents, cross-customer isolation, and RBAC cost permissions.
