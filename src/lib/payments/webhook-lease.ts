export const WEBHOOK_LEASE_TTL_MS = 60_000

export type WebhookRowStatus = 'received' | 'processed' | 'duplicate' | 'failed'

export interface WebhookClaimRow {
  status: WebhookRowStatus | string
  attempts: number
  created_at: string
  payload?: {
    workerId?: string
    leaseExpiresAt?: number
  } | null
}

export type WebhookReclaimDecision =
  | { action: 'already_processed' }
  | { action: 'in_flight'; leaseExpiresAt: number }
  | { action: 'reclaim'; nextAttempts: number; reason: 'failed_retry' | 'expired_lease' }

/**
 * Pure concurrency-safe lease evaluation for `webhook_events`.
 * Uses existing schema statuses: 'received' (active lease), 'processed', 'duplicate', 'failed'.
 * Never reclaims an event while a valid worker lease remains active.
 */
export function evaluateWebhookReclaim(
  existing: WebhookClaimRow,
  nowMs: number = Date.now(),
  leaseTtlMs: number = WEBHOOK_LEASE_TTL_MS
): WebhookReclaimDecision {
  if (existing.status === 'processed' || existing.status === 'duplicate') {
    return { action: 'already_processed' }
  }

  if (existing.status === 'failed') {
    return {
      action: 'reclaim',
      nextAttempts: (existing.attempts || 1) + 1,
      reason: 'failed_retry',
    }
  }

  // status === 'received' (active or abandoned worker lease)
  const payloadLease =
    typeof existing.payload?.leaseExpiresAt === 'number'
      ? existing.payload.leaseExpiresAt
      : new Date(existing.created_at).getTime() + leaseTtlMs

  if (Number.isFinite(payloadLease) && payloadLease > nowMs) {
    return { action: 'in_flight', leaseExpiresAt: payloadLease }
  }

  return {
    action: 'reclaim',
    nextAttempts: (existing.attempts || 1) + 1,
    reason: 'expired_lease',
  }
}

export function buildWebhookLeasePayload(
  workerId: string,
  nowMs: number = Date.now(),
  leaseTtlMs: number = WEBHOOK_LEASE_TTL_MS
) {
  return {
    workerId,
    leaseExpiresAt: nowMs + leaseTtlMs,
  }
}
