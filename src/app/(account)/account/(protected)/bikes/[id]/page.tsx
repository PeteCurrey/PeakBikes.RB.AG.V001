import React from 'react'
import { notFound } from 'next/navigation'
import { requireCustomerSession } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { BikeFromUs } from '@/components/account/BikeFromUs'
import { BikeDossierClient } from '@/components/account/BikeDossierClient'

export const dynamic = 'force-dynamic'

export default async function AccountBikeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { customer } = await requireCustomerSession()
  const { id } = await params
  const db = createSupabaseServiceClient()
  if (!db) notFound()

  const { data: bike } = await db
    .from('customer_bikes')
    .select('*')
    .eq('id', id)
    .eq('customer_id', customer.id)
    .maybeSingle()

  if (!bike) notFound()

  const [allBikesRes, historyRes, componentsRes, warrantiesRes, servicesRes, tasksRes, docsRes] =
    await Promise.all([
      db
        .from('customer_bikes')
        .select('id, ownership_reference, manufacturer, model, is_primary')
        .eq('customer_id', customer.id)
        .order('is_primary', { ascending: false })
        .order('created_at', { ascending: false }),
      db
        .from('bike_ownership_history')
        .select('*')
        .eq('bike_id', bike.id)
        .order('created_at', { ascending: true }),
      db
        .from('bike_components')
        .select('*')
        .eq('bike_id', bike.id)
        .eq('customer_id', customer.id)
        .order('status', { ascending: true })
        .order('created_at', { ascending: false }),
      db
        .from('bike_warranties')
        .select('*')
        .eq('bike_id', bike.id)
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false }),
      db
        .from('bike_service_records')
        .select('*')
        .eq('bike_id', bike.id)
        .eq('customer_id', customer.id)
        .order('service_date', { ascending: false }),
      db
        .from('bike_maintenance_tasks')
        .select('*')
        .eq('bike_id', bike.id)
        .eq('customer_id', customer.id)
        .order('next_due_at', { ascending: true }),
      db
        .from('order_documents')
        .select('id, doc_type, title, file_name, mime_type, file_size_bytes, created_at')
        .eq('bike_id', bike.id)
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false }),
    ])

  return (
    <>
    <BikeFromUs bikeId={bike.id} customerId={customer.id} />
    <BikeDossierClient
      initialBike={bike}
      allBikes={allBikesRes.data ?? []}
      initialHistory={historyRes.data ?? []}
      initialComponents={componentsRes.data ?? []}
      initialWarranties={warrantiesRes.data ?? []}
      initialServices={servicesRes.data ?? []}
      initialTasks={tasksRes.data ?? []}
      initialDocuments={docsRes.data ?? []}
    />
    </>
  )
}
