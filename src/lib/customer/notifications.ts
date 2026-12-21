import { createSupabaseServiceClient } from '@/lib/supabase/server'

export async function createCustomerNotification(params: {
  customerId: string
  eventType: string
  title: string
  body: string
  actionUrl?: string | null
  entityType?: string | null
  entityId?: string | null
}): Promise<void> {
  const db = createSupabaseServiceClient()
  if (!db) return

  await db.from('customer_notifications').insert({
    customer_id: params.customerId,
    event_type: params.eventType,
    title: params.title,
    body: params.body,
    action_url: params.actionUrl ?? null,
    entity_type: params.entityType ?? null,
    entity_id: params.entityId ?? null,
  })
}

export interface PitCrewBikeContext {
  id: string
  ownershipReference: string
  manufacturer: string
  model: string
  modelYear: number | null
  bikeCategory: string
  verificationStatus: string
  warrantyStatus: string
  activeComponents: Array<{
    category: string
    manufacturer: string
    model: string
    installedAt: string | null
  }>
  recentServiceDates: string[]
  overdueMaintenanceCount: number
  upcomingMaintenanceCount: number
}

/**
 * Future Peak Bikes AI Pit Crew context assembler (Architectural Readiness Only).
 * Strictly scoped to the authenticated customer's own records — never exposes
 * wholesale costs, internal admin notes, or other customers' data.
 */
export async function getCustomerPitCrewContext(customerId: string): Promise<{
  customerId: string
  recentOrderIds: string[]
  activeReturnIds: string[]
  openTicketIds: string[]
  documentCount: number
  bikes: PitCrewBikeContext[]
}> {
  const db = createSupabaseServiceClient()
  if (!db) {
    return {
      customerId,
      recentOrderIds: [],
      activeReturnIds: [],
      openTicketIds: [],
      documentCount: 0,
      bikes: [],
    }
  }

  const [ordersRes, returnsRes, ticketsRes, docsRes, bikesRes, compsRes, servicesRes, tasksRes] =
    await Promise.all([
      db
        .from('orders')
        .select('id')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false })
        .limit(10),
      db
        .from('order_returns')
        .select('id')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false })
        .limit(10),
      db
        .from('support_tickets')
        .select('id')
        .eq('customer_id', customerId)
        .in('status', ['open', 'in_progress', 'pending_customer'])
        .limit(10),
      db
        .from('order_documents')
        .select('id', { count: 'exact', head: true })
        .eq('customer_id', customerId),
      db
        .from('customer_bikes')
        .select('id, ownership_reference, manufacturer, model, model_year, bike_category, verification_status, warranty_status')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false })
        .limit(20),
      db
        .from('bike_components')
        .select('bike_id, category, manufacturer, model, installed_at, status')
        .eq('customer_id', customerId)
        .eq('status', 'active'),
      db
        .from('bike_service_records')
        .select('bike_id, service_date')
        .eq('customer_id', customerId)
        .order('service_date', { ascending: false })
        .limit(50),
      db
        .from('bike_maintenance_tasks')
        .select('bike_id, status')
        .eq('customer_id', customerId),
    ])

  const compsByBike = new Map<string, PitCrewBikeContext['activeComponents']>()
  for (const c of compsRes.data ?? []) {
    const list = compsByBike.get(c.bike_id) ?? []
    list.push({
      category: c.category,
      manufacturer: c.manufacturer,
      model: c.model,
      installedAt: c.installed_at ?? null,
    })
    compsByBike.set(c.bike_id, list)
  }

  const servicesByBike = new Map<string, string[]>()
  for (const s of servicesRes.data ?? []) {
    const list = servicesByBike.get(s.bike_id) ?? []
    list.push(s.service_date)
    servicesByBike.set(s.bike_id, list)
  }

  const tasksByBike = new Map<string, { overdue: number; upcoming: number }>()
  for (const t of tasksRes.data ?? []) {
    const counts = tasksByBike.get(t.bike_id) ?? { overdue: 0, upcoming: 0 }
    if (t.status === 'overdue') counts.overdue += 1
    if (t.status === 'upcoming' || t.status === 'due_soon') counts.upcoming += 1
    tasksByBike.set(t.bike_id, counts)
  }

  const bikes: PitCrewBikeContext[] = (bikesRes.data ?? []).map((b: any) => {
    const m = tasksByBike.get(b.id) ?? { overdue: 0, upcoming: 0 }
    return {
      id: String(b.id),
      ownershipReference: b.ownership_reference,
      manufacturer: b.manufacturer,
      model: b.model,
      modelYear: b.model_year ?? null,
      bikeCategory: b.bike_category,
      verificationStatus: b.verification_status,
      warrantyStatus: b.warranty_status,
      activeComponents: compsByBike.get(b.id) ?? [],
      recentServiceDates: (servicesByBike.get(b.id) ?? []).slice(0, 5),
      overdueMaintenanceCount: m.overdue,
      upcomingMaintenanceCount: m.upcoming,
    }
  })

  return {
    customerId,
    recentOrderIds: (ordersRes.data ?? []).map((r: any) => String(r.id)),
    activeReturnIds: (returnsRes.data ?? []).map((r: any) => String(r.id)),
    openTicketIds: (ticketsRes.data ?? []).map((r: any) => String(r.id)),
    documentCount: docsRes.count ?? 0,
    bikes,
  }
}
