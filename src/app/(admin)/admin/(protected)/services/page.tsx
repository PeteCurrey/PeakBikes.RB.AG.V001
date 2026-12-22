import React from 'react'
import { requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { ServicesAdminManager } from '@/components/admin/ServicesAdminManager'

export const dynamic = 'force-dynamic'

export default async function AdminServicesPage() {
  await requireAdminSession('orders:read')
  const db = createSupabaseServiceClient()

  let bookings: any[] = []
  let plans: any[] = []
  let catalog: any[] = []
  let categories: any[] = []
  let areas: any[] = []
  let slots: any[] = []
  let enquiries: any[] = []

  if (db) {
    const [bRes, pRes, cRes, catRes, aRes, sRes, eRes] = await Promise.all([
      db.from('service_bookings').select('*').order('created_at', { ascending: false }).limit(150),
      db.from('service_plans').select('*').order('channel').order('sort_order'),
      db.from('service_catalog').select('*').order('sort_order'),
      db.from('service_categories').select('*').order('sort_order'),
      db.from('mobile_service_areas').select('*').order('postcode_prefix'),
      db
        .from('service_availability_slots')
        .select('*')
        .gte('slot_date', new Date().toISOString().slice(0, 10))
        .order('slot_date')
        .limit(100),
      db.from('mobile_area_enquiries').select('*').order('created_at', { ascending: false }).limit(50),
    ])

    bookings = bRes.data ?? []
    plans = pRes.data ?? []
    catalog = cRes.data ?? []
    categories = catRes.data ?? []
    areas = aRes.data ?? []
    slots = sRes.data ?? []
    enquiries = eRes.data ?? []
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.18em] text-av-accent">
          Service Operations
        </p>
        <h1 className="font-display text-2xl text-av-ivory mt-1">
          Workshop &amp; Mobile Services
        </h1>
        <p className="text-xs text-av-mist mt-1">
          Manage workshop &amp; mobile bookings, service categories, repair catalogue, service plans, coverage postcodes, and appointment slots.
        </p>
      </div>

      <ServicesAdminManager
        initialBookings={bookings}
        initialPlans={plans}
        initialCatalog={catalog}
        initialCategories={categories}
        initialAreas={areas}
        initialSlots={slots}
        initialEnquiries={enquiries}
      />
    </div>
  )
}
