# Peak Bikes — Peak Club Technical Architecture 001

**Document ID:** `PEAK_CLUB_TECHNICAL_ARCHITECTURE_001`

---

## 1. Stripe Billing Evaluation
- **Recommendation:** Use **Stripe Billing** (Stripe Checkout in `subscription` mode + Stripe Customer Portal + existing `verifyAndParseStripeWebhook` HMAC endpoint pattern) rather than building custom card-on-file cron charging.
- **Why:** Handles SCA/3DS, dunning/Smart Retries, VAT tax-rate line items, proration, and hosted Customer Portal cleanly.

## 2. Proposed Future Schema (`0019_peak_club_subscriptions.sql` — Design Only)
- `membership_plans` (`slug`, `name`, `tier`, `billing_interval`, `price_gbp`, `stripe_price_id`, `is_active`)
- `customer_subscriptions` (`customer_id`, `plan_id`, `stripe_customer_id`, `stripe_subscription_id` unique, `status` [`trialing`, `active`, `past_due`, `canceled`, `unpaid`], `current_period_start`, `current_period_end`, `cancel_at_period_end`, `canceled_at`, `cooling_off_ends_at`)
- `subscription_events` (immutable audit ledger synced from verified Stripe webhook `event.id`)
- `membership_entitlements` / server helper `requirePeakClubPlus(customerId)`

## 3. Security & UK Legal Compliance (DMCC Act 2024)
- **Server-Side Entitlements:** Every paid feature (AI Pit Crew API, member pricing in `/api/checkout`, priority support flag) must verify `customer_subscriptions.status IN ('active', 'trialing') AND current_period_end > now()` server-side. Frontend badges never grant access.
- **UK DMCC Act 2024 & SCRs 2026 (effective 1 Jan 2027):** Architecture must support pre-contract summary before checkout, **14-day initial & renewal cooling-off windows** with pro-rata refund handling, **automated durable-medium renewal reminder notices** (via `automation_queue` + email), and **frictionless online cancellation** (direct `Cancel Membership` action).
- **UK VAT:** Commercial B2C memberships are standard-rated at **20% VAT** (HMRC Notice 741A / 701/5); obtain formal UK tax/legal sign-off before launch.
