# PEAK CD009 — RLS & Security Acceptance
**Target:** Peak Bikes Application & Supabase Staging (`eppddahwzrfeavsyxobz`)

## 1. Security Controls Verified
- **Environment Separation:** `getStripeServerClient()` and `getStripeBillingClient()` throw if `sk_live_` or `rk_live_` is configured; `isStripeTestModeConfigured()` and `isStripeBillingConfigured()` return `false` for non-test keys.
- **Webhook Security:** `/api/webhooks/payments` and `/api/webhooks/subscriptions` reject missing/forged signatures with `401` (verified via Playwright and unit tests).
- **Customer & Subscription Isolation:** `POST /api/account/peak-club/checkout` rejects unauthenticated callers with `401`; `getCustomerEntitlementContext()` resolves subscriptions strictly from server-side `customer_id`.
- **No Secret Leakage:** `/checkout` and `/account/peak-club` HTML responses contain zero `sk_live_`, `rk_live_`, or `whsec_` strings.
- **Database RLS:** CD008A live two-customer and `anon` RLS isolation checks on `member_benefit_usages`, `member_pricing_rules`, `member_delivery_policies`, `support_sla_config`, and `product_variants.cost_price_gbp` remain intact.
