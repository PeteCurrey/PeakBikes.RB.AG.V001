# PEAK CD010A — Stripe Environment Verification
**Target:** `src/lib/payments/stripe-client.ts` (`validateStripeEnvironment()`), `src/lib/payments/stripe-billing.ts`

## 1. 8-Cell Environment Matrix Verified (`webhook-recovery-010a.test.ts`)
| Environment (`VERCEL_ENV`) | Credentials | Expected & Observed |
|---|---|---|
| `production` | `sk_live_` + `pk_live_` | **Accept** (`valid: true, mode: 'live'`) |
| `production` | `sk_test_` + `pk_test_` | **Reject** (`valid: false, mode: 'mismatch'`) |
| `production` | `sk_live_` + `pk_test_` (mixed) | **Reject** (`valid: false, mode: 'mismatch'`) |
| `preview` (Staging) | `sk_test_` + `pk_test_` | **Accept** (`valid: true, mode: 'test'`) |
| `preview` (Staging) | `sk_live_` + `pk_live_` | **Reject** (`valid: false, mode: 'mismatch'`) |
| `undefined` (Local Dev) | `sk_test_` + `pk_test_` | **Accept** (`valid: true, mode: 'test'`) |
| `undefined` (Local Dev) | `sk_live_` + `pk_live_` | **Reject** (`valid: false, mode: 'mismatch'`) |
| Any | Missing `STRIPE_SECRET_KEY` | **Fail closed** (`valid: false, mode: 'unconfigured'`) |

## 2. VAT & Stripe Tax Status
- **UK VAT calculation readiness:** **PASS** (VAT-inclusive retail pricing, `calculateOrderTotals()`, `computeSubscriptionVatBreakdown()`, exact pence reconciliation).
- **Stripe Tax automation readiness:** **NOT VERIFIED / NOT ENABLED** (optional for launch; requires Peak Bikes' verified UK VAT registration number and Stripe Tax Dashboard setup).
