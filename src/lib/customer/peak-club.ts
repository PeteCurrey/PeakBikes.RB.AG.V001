import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'
import { createCustomerNotification } from '@/lib/customer/notifications'
import {
  buildPeakClubNextActions,
  RETENTION_EVENT_TYPES,
  type PeakClubNextAction,
  type RetentionEventType,
} from '@/lib/customer/peak-club-rules'

export { buildPeakClubNextActions, RETENTION_EVENT_TYPES }
export type { PeakClubNextAction, RetentionEventType }

export interface PeakClubSummary {
  customerId: string
  tier: 'free'
  tierLabel: 'Peak Club Free'
  memberSince: string
  bikesCount: number
  verifiedBikesCount: number
  activeComponentsCount: number
  warrantiesCount: number
  servicesCount: number
  overdueMaintenanceCount: number
  upcomingMaintenanceCount: number
  ordersCount: number
  documentsCount: number
  openTicketsCount: number
  nextActions: PeakClubNextAction[]
}

/**
 * Non-blocking server-side retention event logger.
 * Writes deduplicated `retention.<eventType>` entries to `audit_logs` without
 * exposing PII or breaking core customer operations.
 */
export async function recordRetentionEvent(params: {
  customerId: string
  authUserId?: string | null
  email: string
  eventType: RetentionEventType
  entityType?: string
  entityId?: string | null
  dedupeKey?: string
  metadata?: Record<string, unknown>
}): Promise<void> {
  try {
    const db = createSupabaseServiceClient()
    if (!db) return

    const action = `retention.${params.eventType}`
    if (params.dedupeKey) {
      const { data: existing } = await db
        .from('audit_logs')
        .select('id')
        .eq('action', action)
        .eq('entity_id', params.entityId ?? params.customerId)
        .contains('after_data', { dedupeKey: params.dedupeKey })
        .limit(1)
        .maybeSingle()

      if (existing) return
    }

    await recordAuditLog({
      actorId: null,
      actorEmail: params.email,
      action,
      entityType: params.entityType ?? 'customer',
      entityId: params.entityId ?? params.customerId,
      afterData: {
        customerId: params.customerId,
        eventType: params.eventType,
        ...(params.dedupeKey ? { dedupeKey: params.dedupeKey } : {}),
        ...(params.metadata ?? {}),
      },
    })
  } catch {
    // Analytics failures must never break core customer functionality
  }
}

/**
 * Deduplicated lifecycle notification helper respecting cooldown windows.
 */
export async function triggerLifecycleNotification(params: {
  customerId: string
  eventType: string
  title: string
  body: string
  actionUrl?: string | null
  entityType?: string | null
  entityId?: string | null
  cooldownDays?: number
}): Promise<void> {
  try {
    const db = createSupabaseServiceClient()
    if (!db) return

    let query = db
      .from('customer_notifications')
      .select('id, created_at')
      .eq('customer_id', params.customerId)
      .eq('event_type', params.eventType)
      .order('created_at', { ascending: false })
      .limit(1)

    if (params.entityId) {
      query = query.eq('entity_id', params.entityId)
    }

    const { data: recent } = await query.maybeSingle()
    if (recent) {
      if (!params.cooldownDays) return
      const ageDays = (Date.now() - new Date(recent.created_at).getTime()) / 86_400_000
      if (ageDays < params.cooldownDays) return
    }

    await createCustomerNotification({
      customerId: params.customerId,
      eventType: params.eventType,
      title: params.title,
      body: params.body,
      actionUrl: params.actionUrl,
      entityType: params.entityType,
      entityId: params.entityId,
    })
  } catch {
    // Non-blocking lifecycle engagement
  }
}

export async function getPeakClubSummary(
  customerId: string,
  memberSince: string
): Promise<PeakClubSummary> {
  const db = createSupabaseServiceClient()
  if (!db) {
    return {
      customerId,
      tier: 'free',
      tierLabel: 'Peak Club Free',
      memberSince,
      bikesCount: 0,
      verifiedBikesCount: 0,
      activeComponentsCount: 0,
      warrantiesCount: 0,
      servicesCount: 0,
      overdueMaintenanceCount: 0,
      upcomingMaintenanceCount: 0,
      ordersCount: 0,
      documentsCount: 0,
      openTicketsCount: 0,
      nextActions: buildPeakClubNextActions({
        bikes: [],
        componentBikeIds: new Set(),
        overdueMaintenanceCount: 0,
        firstOverdueBikeId: null,
      }),
    }
  }

  const [bikesRes, compsRes, warRes, svcRes, tasksRes, ordRes, docRes, tktRes] = await Promise.all([
    db
      .from('customer_bikes')
      .select('id, manufacturer, model, frame_serial_number, verification_status, warranty_status')
      .eq('customer_id', customerId),
    db
      .from('bike_components')
      .select('id, bike_id, status')
      .eq('customer_id', customerId)
      .eq('status', 'active'),
    db
      .from('bike_warranties')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customerId),
    db
      .from('bike_service_records')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customerId),
    db
      .from('bike_maintenance_tasks')
      .select('id, bike_id, status')
      .eq('customer_id', customerId),
    db
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customerId)
      .neq('status', 'cancelled'),
    db
      .from('order_documents')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customerId),
    db
      .from('support_tickets')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customerId)
      .in('status', ['open', 'in_progress', 'pending_customer']),
  ])

  const bikes = bikesRes.data ?? []
  const comps = compsRes.data ?? []
  const tasks = tasksRes.data ?? []
  const overdueTasks = tasks.filter((t: any) => t.status === 'overdue')
  const upcomingTasks = tasks.filter((t: any) => t.status === 'upcoming' || t.status === 'due_soon')

  const componentBikeIds = new Set(comps.map((c: any) => String(c.bike_id)))

  return {
    customerId,
    tier: 'free',
    tierLabel: 'Peak Club Free',
    memberSince,
    bikesCount: bikes.length,
    verifiedBikesCount: bikes.filter((b: any) => b.verification_status === 'verified').length,
    activeComponentsCount: comps.length,
    warrantiesCount: warRes.count ?? 0,
    servicesCount: svcRes.count ?? 0,
    overdueMaintenanceCount: overdueTasks.length,
    upcomingMaintenanceCount: upcomingTasks.length,
    ordersCount: ordRes.count ?? 0,
    documentsCount: docRes.count ?? 0,
    openTicketsCount: tktRes.count ?? 0,
    nextActions: buildPeakClubNextActions({
      bikes,
      componentBikeIds,
      overdueMaintenanceCount: overdueTasks.length,
      firstOverdueBikeId: overdueTasks[0]?.bike_id ?? null,
    }),
  }
}

export async function getAdminRetentionOverview() {
  const db = createSupabaseServiceClient()
  if (!db) {
    return null
  }

  const thirtyDaysAgo = new Date(Date.now() - 30 * 86_400_000).toISOString()

  const [custRes, bikesRes, ordersRes, ticketsRes, eventsRes] = await Promise.all([
    db.from('customers').select('id, created_at, auth_user_id').order('created_at', { ascending: false }).limit(1000),
    db.from('customer_bikes').select('id, customer_id, frame_serial_number, verification_status, created_at').limit(2000),
    db.from('orders').select('id, customer_id, status, created_at').neq('status', 'cancelled').limit(2000),
    db.from('support_tickets').select('id, customer_id, status').limit(1000),
    db
      .from('audit_logs')
      .select('id, action, entity_id, after_data, created_at')
      .like('action', 'retention.%')
      .order('created_at', { ascending: false })
      .limit(200),
  ])

  const customers = custRes.data ?? []
  const bikes = bikesRes.data ?? []
  const orders = ordersRes.data ?? []
  const tickets = ticketsRes.data ?? []
  const events = eventsRes.data ?? []

  const totalCustomers = customers.length
  const peakClubFreeMembers = customers.filter((c: any) => Boolean(c.auth_user_id)).length

  const bikeCustomers = new Set(bikes.map((b: any) => String(b.customer_id)))
  const customersWithBike = bikeCustomers.size
  const avgBikesPerGarageCustomer =
    customersWithBike > 0 ? Math.round((bikes.length / customersWithBike) * 100) / 100 : 0

  const bikesWithSerial = bikes.filter(
    (b: any) => b.frame_serial_number && String(b.frame_serial_number).trim() !== ''
  ).length
  const ownershipCompletionPct =
    bikes.length > 0 ? Math.round((bikesWithSerial / bikes.length) * 1000) / 10 : 0

  const ordersByCustomer = new Map<string, number>()
  for (const o of orders) {
    if (!o.customer_id) continue
    ordersByCustomer.set(o.customer_id, (ordersByCustomer.get(o.customer_id) ?? 0) + 1)
  }
  const repeatCustomers = Array.from(ordersByCustomer.values()).filter((n) => n > 1).length
  const customersWithOrders = ordersByCustomer.size
  const repeatPurchaseRatePct =
    customersWithOrders > 0 ? Math.round((repeatCustomers / customersWithOrders) * 1000) / 10 : 0

  const activeCustomerIds30d = new Set<string>()
  for (const e of events) {
    if (e.created_at >= thirtyDaysAgo && e.after_data?.customerId) {
      activeCustomerIds30d.add(String(e.after_data.customerId))
    }
  }

  const supportEngagedCustomers = new Set(tickets.map((t: any) => String(t.customer_id))).size

  // Monthly cohort breakdown (derived from customers.created_at)
  const cohortMap = new Map<string, { month: string; customers: number; withBikes: number; repeatBuyers: number }>()
  for (const c of customers) {
    const month = String(c.created_at).slice(0, 7)
    const row = cohortMap.get(month) ?? { month, customers: 0, withBikes: 0, repeatBuyers: 0 }
    row.customers += 1
    if (bikeCustomers.has(String(c.id))) row.withBikes += 1
    if ((ordersByCustomer.get(String(c.id)) ?? 0) > 1) row.repeatBuyers += 1
    cohortMap.set(month, row)
  }

  return {
    totalCustomers,
    peakClubFreeMembers,
    customersWithBike,
    totalBikes: bikes.length,
    avgBikesPerGarageCustomer,
    monthlyActiveCustomers30d: activeCustomerIds30d.size,
    repeatCustomers,
    repeatPurchaseRatePct,
    supportEngagedCustomers,
    ownershipCompletionPct,
    cohorts: Array.from(cohortMap.values()).sort((a, b) => b.month.localeCompare(a.month)).slice(0, 6),
    recentEvents: events.slice(0, 20),
  }
}
