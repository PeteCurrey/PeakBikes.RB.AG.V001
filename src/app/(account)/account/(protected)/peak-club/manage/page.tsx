import React from 'react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { getCustomerEntitlementContext } from '@/lib/customer/entitlements'
import { isStripeBillingConfigured } from '@/lib/payments/stripe-billing'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { PeakClubManageClient } from '@/components/account/PeakClubManageClient'

export const dynamic = 'force-dynamic'

export default async function PeakClubManagePage() {
  const { customer } = await requireCustomerSession()
  const db = createSupabaseServiceClient()

  const [entCtx, eventsRes] = await Promise.all([
    getCustomerEntitlementContext(customer),
    db
      ? db
          .from('subscription_events')
          .select('id, event_type, previous_status, new_status, amount_gbp, created_at')
          .eq('customer_id', customer.id)
          .order('created_at', { ascending: false })
          .limit(20)
      : Promise.resolve({ data: [] as any[] }),
  ])

  return (
    <PeakClubManageClient
      initialTier={entCtx.tier}
      initialSub={entCtx.subscription}
      initialEvents={eventsRes.data ?? []}
      stripeConfigured={isStripeBillingConfigured()}
    />
  )
}
