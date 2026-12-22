export const ENTITLEMENT_KEYS = [
  'peak_club_plus',
  'ai_pit_crew',
  'member_pricing',
  'member_product_pricing',
  'enhanced_delivery',
  'priority_support',
  'reduced_free_shipping_threshold',
  'partner_service_benefits',
] as const

export type EntitlementKey = (typeof ENTITLEMENT_KEYS)[number]

export type SubscriptionStatus =
  | 'incomplete'
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'unpaid'
  | 'expired'

export interface SubscriptionAccessInput {
  status: SubscriptionStatus | string
  currentPeriodEnd?: string | null
  gracePeriodEndsAt?: string | null
  cancelAtPeriodEnd?: boolean
  endedAt?: string | null
}

export interface SubscriptionAccessDecision {
  hasPlusAccess: boolean
  reason:
    | 'active'
    | 'trialing'
    | 'grace_period'
    | 'canceled_period_end'
    | 'grace_expired'
    | 'period_expired'
    | 'inactive_status'
}

export function evaluateSubscriptionAccess(
  sub: SubscriptionAccessInput | null | undefined,
  now: Date = new Date()
): SubscriptionAccessDecision {
  if (!sub) {
    return { hasPlusAccess: false, reason: 'inactive_status' }
  }

  const nowMs = now.getTime()
  const periodEndMs = sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).getTime() : null
  const graceEndMs = sub.gracePeriodEndsAt ? new Date(sub.gracePeriodEndsAt).getTime() : null

  if (sub.status === 'active' || sub.status === 'trialing') {
    if (periodEndMs !== null && !Number.isNaN(periodEndMs) && periodEndMs <= nowMs) {
      return { hasPlusAccess: false, reason: 'period_expired' }
    }
    return {
      hasPlusAccess: true,
      reason: sub.status === 'trialing' ? 'trialing' : 'active',
    }
  }

  if (sub.status === 'past_due') {
    if (graceEndMs !== null && !Number.isNaN(graceEndMs) && graceEndMs > nowMs) {
      return { hasPlusAccess: true, reason: 'grace_period' }
    }
    return { hasPlusAccess: false, reason: 'grace_expired' }
  }

  if (sub.status === 'canceled') {
    if (
      sub.cancelAtPeriodEnd &&
      !sub.endedAt &&
      periodEndMs !== null &&
      !Number.isNaN(periodEndMs) &&
      periodEndMs > nowMs
    ) {
      return { hasPlusAccess: true, reason: 'canceled_period_end' }
    }
    return { hasPlusAccess: false, reason: 'inactive_status' }
  }

  return { hasPlusAccess: false, reason: 'inactive_status' }
}

export function computeSubscriptionVatBreakdown(
  grossGbp: number,
  vatRate: number = 0.2
): { grossAmountGbp: number; vatAmountGbp: number; netAmountGbp: number } {
  const gross = Math.round(grossGbp * 100) / 100
  const net = Math.round((gross / (1 + vatRate)) * 100) / 100
  const vat = Math.round((gross - net) * 100) / 100
  return {
    grossAmountGbp: gross,
    vatAmountGbp: vat,
    netAmountGbp: net,
  }
}

/**
 * Enforces that private membership plans (`is_public === false`) cannot be purchased
 * by ordinary customers or in production. In non-production environments, only
 * explicitly allowlisted staging test accounts (`PEAK_CLUB_TEST_ALLOWLIST_EMAILS`)
 * may access private plans for external Stripe test verification.
 */
export function canCustomerAccessMembershipPlan(params: {
  isPublic: boolean
  isActive: boolean
  customerEmail: string
  vercelEnv?: string
  allowlistEmails?: string
}): boolean {
  if (!params.isActive) return false
  if (params.isPublic) return true
  if (params.vercelEnv === 'production') return false

  const rawAllowlist = params.allowlistEmails ?? ''
  const allowed = rawAllowlist
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  return allowed.includes(params.customerEmail.trim().toLowerCase())
}
