# PEAK CD011 — Refund & Dispute Verification
**Status:** **Blocked on External Stripe Test-Mode Credentials**

- Genuine Stripe test-mode refund (`charge.refunded`) and dispute simulation (`charge.dispute.created`) against `api.stripe.com` could **not** be executed without `sk_test_...` and `whsec_...` test credentials.
- Local unit tests for `computePaymentStatusAfterRefund()` and signed `charge.refunded` / `charge.dispute.created` webhook parsing remain verified.
