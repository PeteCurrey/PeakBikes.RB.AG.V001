# PEAK CD010 — Production Release Scorecard
**Project:** Peak Bikes (`PeteCurrey/PeakBikes.RB.AG.V001`)  
**Target:** Production Readiness Assessment (Staging `eppddahwzrfeavsyxobz`)

| Area | Status | Evidence & Notes |
|---|---|---|
| Ecommerce checkout | **PASS WITH RESTRICTIONS** | Server-side calculation, stock/discount atomicity, `/checkout` `CartProvider` fix, and Embedded Checkout verified locally; live Stripe test-mode session blocked by `rk_live_` in `.env.local`. |
| Payment security | **PASS** | Server-side pricing, `idempotencyKey`, webhook-only confirmation, and `cost_price_gbp` isolation verified. |
| Webhook reliability | **PASS** | Raw-body HMAC verification, concurrency-safe `webhook_events` `'processing'` claim, `'failed'` retry recovery, `payment_pending` gating, and `charge.dispute.created` verified. |
| Refund handling | **PASS WITH RESTRICTIONS** | Refund ceiling math and `charge.refunded` handler verified by unit tests; live Stripe test-mode refund webhook awaits `sk_test_`. |
| Dispute handling | **PASS WITH RESTRICTIONS** | `charge.dispute.created` signature parsing and `reconciliation_status = 'disputed'` verified locally; live Stripe test-mode dispute event awaits `sk_test_`. |
| Stock reconciliation | **PASS** | Atomic `reserve_order_stock`, `release_variant_stock`, and delayed-payment expiry reconciliation verified. |
| UK VAT calculations | **PASS** | VAT-inclusive retail calculation (`£1,200` = `£1,000` net + `£200` VAT), pence reconciliation, and staff/trade display separation verified. |
| Stripe Tax automation | **NOT VERIFIED** | Requires Peak Bikes' verified UK VAT registration number and Stripe Tax Dashboard setup; not enabled. |
| Subscription lifecycle | **PASS WITH RESTRICTIONS** | Payment-gated `checkout.session.completed`, lifecycle sync, and cancellation/expiry revocation verified; live Stripe test-mode subscription awaits `sk_test_` + `stripe_price_id`. |
| Membership entitlements | **PASS** | `evaluateSubscriptionAccess()` and CD008 benefits (`member_product_pricing`, `enhanced_delivery`, `priority_support`) verified; all paid plans/flags remain inactive. |
| Customer isolation | **PASS** | Live staging two-customer & `anon` RLS checks and API auth checks (`401`/`403`) passed. |
| Admin RBAC | **PASS** | `customers:read`, `settings:manage`, `products:cost_read`, and `audit_logs` enforced server-side. |
| Supabase security | **PASS** | Staging `eppddahwzrfeavsyxobz` migrations `0000`–`0021`, RLS, and `SECURITY DEFINER` hardening verified. |
| Deployment configuration | **PASS WITH RESTRICTIONS** | `validateStripeEnvironment()` enforces strict prod/staging key separation; `.env.local` currently holds `rk_live_`/`pk_live_`. |
| External Stripe testing | **NOT VERIFIED (BLOCKED)** | Blocked by missing `sk_test_`/`pk_test_` keys in `.env.local` and `stripe_price_id = null` on staging `membership_plans`. |
| Production configuration | **PASS (AUDITED, UNCHANGED)** | Production Supabase and live Stripe untouched; paid membership plans remain `is_public = false`. |
