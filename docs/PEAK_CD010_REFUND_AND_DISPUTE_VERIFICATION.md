# PEAK CD010 — Refund & Dispute Verification
**Scope:** `POST /api/webhooks/payments`, `src/lib/admin/orders.ts`

## 1. Refund Lifecycle
- `computePaymentStatusAfterRefund()` enforces `alreadyRefundedGbp + newRefundGbp <= orderTotalGbp` and distinguishes `partially_refunded` vs `refunded`.
- `charge.refunded` webhook events update `orders.payment_status`, transition full refunds to `orders.status = 'refunded'`, confirm `order_refunds` (`status = 'succeeded'`), and do **not** trigger duplicate stock movements.
- Duplicate `charge.refunded` events are deduplicated via `webhook_events` (`status = 'processed'`).

## 2. Dispute Lifecycle
- `charge.dispute.created` is verified and parsed via `verifyAndParseStripeWebhook()`, updating `orders.reconciliation_status = 'disputed'` without altering stock or granting entitlements.

## 3. External Test Status
- Refund and dispute payload parsing, signature verification, and status math are verified locally via unit tests; live Stripe test-mode refund/dispute webhooks await `sk_test_` / `whsec_` test configuration.
