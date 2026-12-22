# PEAK CD010A — Webhook Crash Recovery Audit
**Target:** `src/lib/payments/webhook-lease.ts`, `src/app/api/webhooks/payments/route.ts`

## 1. Schema Compatibility Finding & Remediation
- **Critical Finding Resolved:** `webhook_events.status` in `202612210012_security_definer_hardening_integrations.sql` has `check (status in ('received', 'processed', 'duplicate', 'failed'))`. CD010's `'processing'` status would have failed the DB check constraint.
- **Remediation:** Implemented `evaluateWebhookReclaim()` and `buildWebhookLeasePayload()` using `status = 'received'` with `{ workerId, leaseExpiresAt }` stored in `payload` (`WEBHOOK_LEASE_TTL_MS = 60_000`) and `attempts` compare-and-swap.

## 2. Failure & Concurrency Scenarios Verified
1. **Simultaneous deliveries:** Second worker sees active lease (`leaseExpiresAt > now`) and receives HTTP `409` without running business mutations.
2. **Worker crash after claiming / mid-mutation:** Lease expires after 60s; subsequent Stripe retry atomically reclaims the row via `.eq('status', 'received').eq('attempts', existing.attempts)`.
3. **Worker crash after `order_payments` insert before `'processed'`:** Reclaim checks `order_payments.provider_event_id` before inserting; `reserve_order_stock` / `release_variant_stock` use deterministic `p_idempotency_key` values and `order.status === 'pending_payment'` guards.
4. **Two workers racing to reclaim a failed/expired event:** Compare-and-swap on `status` + `attempts` allows only one winner; loser receives `409`.
5. **Processed/duplicate events:** Immediately return `200 { ok: true, deduplicated: true }`.
