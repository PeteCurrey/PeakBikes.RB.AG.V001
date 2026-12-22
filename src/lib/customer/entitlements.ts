import { CustomerAuthorizationError, requireCustomerSession, type CustomerProfile } from '@/lib/customer/auth'
import {
  evaluateSubscriptionAccess,
  type EntitlementKey,
  type SubscriptionAccessDecision,
} from '@/lib/customer/entitlement-rules'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export { evaluateSubscriptionAccess, computeSubscriptionVatBreakdown, ENTITLEMENT_KEYS } from '@/lib/customer/entitlement-rules'
export type { EntitlementKey, SubscriptionAccessDecision } from '@/lib/customer/entitlement-rules'

export interface CustomerEntitlementContext {
  customer: CustomerProfile
  tier: 'free' | 'plus'
  subscription: any | null
  access: SubscriptionAccessDecision
  enabledEntitlements: EntitlementKey[]
}

export async function getCustomerEntitlementContext(
  customer: CustomerProfile
): Promise<CustomerEntitlementContext> {
  const db = createSupabaseServiceClient()
  if (!db) {
    return {
      customer,
      tier: 'free',
      subscription: null,
      access: { hasPlusAccess: false, reason: 'inactive_status' },
      enabledEntitlements: [],
    }
  }

  const [subRes, entRes] = await Promise.all([
    db
      .from('customer_subscriptions')
      .select('*, membership_plans ( id, slug, name, billing_interval, price_gbp, vat_rate )')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    db
      .from('membership_entitlements')
      .select('key, is_feature_enabled')
      .eq('is_feature_enabled', true),
  ])

  const sub = subRes.data ?? null
  const access = evaluateSubscriptionAccess(
    sub
      ? {
          status: sub.status,
          currentPeriodEnd: sub.current_period_end,
          gracePeriodEndsAt: sub.grace_period_ends_at,
          cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
          endedAt: sub.ended_at,
        }
      : null
  )

  const enabledEntitlements: EntitlementKey[] = access.hasPlusAccess
    ? ((entRes.data ?? []).map((r: any) => r.key) as EntitlementKey[])
    : []

  return {
    customer,
    tier: access.hasPlusAccess ? 'plus' : 'free',
    subscription: sub,
    access,
    enabledEntitlements,
  }
}

/**
 * Mandatory server-side entitlement guard for Peak Club Plus features.
 * Resolves the authenticated customer, validates authoritative subscription state,
 * and confirms the requested entitlement key is enabled.
 */
export async function requirePeakClubPlus(
  entitlementKey: EntitlementKey = 'peak_club_plus'
): Promise<CustomerEntitlementContext> {
  const { customer } = await requireCustomerSession()
  const ctx = await getCustomerEntitlementContext(customer)

  if (!ctx.access.hasPlusAccess) {
    throw new CustomerAuthorizationError(
      'Active Peak Club Plus membership required.',
      403,
      'account_conflict'
    )
  }

  if (!ctx.enabledEntitlements.includes(entitlementKey)) {
    throw new CustomerAuthorizationError(
      `Peak Club Plus benefit (${entitlementKey}) is not yet active.`,
      403,
      'account_conflict'
    )
  }

  return ctx
}
