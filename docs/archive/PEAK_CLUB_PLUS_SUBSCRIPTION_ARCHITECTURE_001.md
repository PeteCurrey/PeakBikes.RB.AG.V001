# Peak Bikes — Peak Club Plus Subscription Architecture 001

**Document ID:** `PEAK_CLUB_PLUS_SUBSCRIPTION_ARCHITECTURE_001`

- Reuses `public.customers` (adding `stripe_customer_id`) and `public.webhook_events` without duplicating customer or payment ledgers.
- Enforces **one active paid subscription per customer** via partial unique index `idx_customer_subscriptions_one_active`.
- Separates gross GBP price, 20% UK VAT, and net ex-VAT revenue on every subscription row.
- Protects Peak Club Free unconditionally: cancelling Peak Club Plus never deletes bikes, components, warranties, or service records.
