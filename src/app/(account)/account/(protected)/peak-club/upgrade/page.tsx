import React from 'react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { getCustomerEntitlementContext } from '@/lib/customer/entitlements'
import { visibleMembershipPlans } from '@/lib/customer/membership-plans'
import { isStripeBillingConfigured } from '@/lib/payments/stripe-billing'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { PeakClubUpgradeClient } from '@/components/account/PeakClubUpgradeClient'

export const dynamic = 'force-dynamic'

export default async function PeakClubUpgradePage() {
  const { customer } = await requireCustomerSession()
  const db = createSupabaseServiceClient()

  const [entCtx, plans] = await Promise.all([
    getCustomerEntitlementContext(customer),
    visibleMembershipPlans(db, customer.email),
  ])

  return (
    <PeakClubUpgradeClient
      plans={plans}
      stripeConfigured={isStripeBillingConfigured()}
      hasActiveSub={entCtx.access.hasPlusAccess}
    />
  )
}
