import React from 'react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { getCustomerEntitlementContext } from '@/lib/customer/entitlements'
import { hasCustomerBenefitEntitlement, loadActiveBenefitsConfig } from '@/lib/customer/benefits'
import { SupportCentreClient } from '@/components/account/SupportCentreClient'

export const dynamic = 'force-dynamic'

export default async function CustomerSupportPage() {
  const { customer } = await requireCustomerSession()
  const db = createSupabaseServiceClient()

  let tickets: any[] = []
  let orders: { id: string; order_number: string }[] = []
  let returns: { id: string; return_number: string }[] = []

  const [entitlementCtx, benefitsConfig] = await Promise.all([
    getCustomerEntitlementContext(customer),
    loadActiveBenefitsConfig(),
  ])
  const plusSla = benefitsConfig.slaConfigs.find((s) => s.tier === 'plus')
  const prioritySupportActive =
    hasCustomerBenefitEntitlement(entitlementCtx, 'priority_support') && Boolean(plusSla?.isActive)

  if (db) {
    const [tickRes, ordRes, retRes] = await Promise.all([
      db
        .from('support_tickets')
        .select('id, ticket_number, subject, category, status, priority, is_priority_club, membership_tier, sla_target_hours, updated_at, orders(order_number)')
        .eq('customer_id', customer.id)
        .order('updated_at', { ascending: false })
        .limit(50),
      db
        .from('orders')
        .select('id, order_number')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false })
        .limit(20),
      db
        .from('order_returns')
        .select('id, return_number')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false })
        .limit(20),
    ])
    tickets = tickRes.data ?? []
    orders = (ordRes.data ?? []) as any[]
    returns = (retRes.data ?? []) as any[]
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-pb-border pb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-av-accent mb-1.5">My Ownership</p>
          <h1 className="text-2xl font-light text-av-ivory tracking-tight">Support Centre</h1>
          <p className="text-sm text-av-mist mt-1">
            Start a conversation with Peak Bikes specialists or track your existing support requests.
          </p>
        </div>
        {prioritySupportActive && (
          <div className="px-3 py-1.5 rounded-sm border border-av-accent/50 bg-av-accent/10 text-xs text-av-accent uppercase tracking-[0.12em]">
            Priority Club Support · {plusSla?.firstResponseTargetHours ?? 12}h Target
          </div>
        )}
      </div>

      <SupportCentreClient
        initialTickets={tickets}
        orders={orders}
        returns={returns}
        prioritySupportActive={prioritySupportActive}
      />
    </div>
  )
}
