import React from 'react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { canCustomerAccessMembershipPlan } from '@/lib/customer/entitlement-rules'
import { getCustomerEntitlementContext } from '@/lib/customer/entitlements'
import { isStripeBillingConfigured } from '@/lib/payments/stripe-billing'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { PeakClubUpgradeClient } from '@/components/account/PeakClubUpgradeClient'

export const dynamic = 'force-dynamic'

export default async function PeakClubUpgradePage() {
  const { customer } = await requireCustomerSession()
  const db = createSupabaseServiceClient()

  const [entCtx, plansRes] = await Promise.all([
    getCustomerEntitlementContext(customer),
    db
      ? db
          .from('membership_plans')
          .select('id, slug, name, billing_interval, price_gbp, vat_rate, is_public, is_active')
          .eq('is_active', true)
          .order('price_gbp', { ascending: true })
      : Promise.resolve({ data: [] as any[] }),
  ])

  const visiblePlans = (plansRes.data ?? []).filter((p: any) =>
    canCustomerAccessMembershipPlan({
      isPublic: Boolean(p.is_public),
      isActive: Boolean(p.is_active),
      customerEmail: customer.email,
      vercelEnv: process.env.VERCEL_ENV,
      allowlistEmails: process.env.PEAK_CLUB_TEST_ALLOWLIST_EMAILS,
    })
  )

  return (
    <PeakClubUpgradeClient
      plans={visiblePlans}
      stripeConfigured={isStripeBillingConfigured()}
      hasActiveSub={entCtx.access.hasPlusAccess}
    />
  )
}
