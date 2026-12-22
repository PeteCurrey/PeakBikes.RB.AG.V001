import type { Metadata } from 'next'
import React from 'react'
import { getCustomerSessionContext } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { getServiceCatalog, getServicePlans } from '@/lib/services/catalog'
import { getAvailableServiceSlots } from '@/lib/services/bookings'
import {
  ServiceBookingFlow,
  type CustomerGarageBikeOption,
} from '@/components/services/ServiceBookingFlow'

export const metadata: Metadata = {
  title: 'Book a Workshop Service | Peak Bikes Chesterfield',
  description:
    'Book your bicycle into the Peak Bikes Chesterfield workshop for servicing, repairs, safety inspections, or diagnostics.',
  alternates: { canonical: 'https://peakbikes.co.uk/services/workshop-booking' },
}

export const dynamic = 'force-dynamic'

export default async function WorkshopBookingPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; service?: string }>
}) {
  const sp = await searchParams
  const [plans, services, slots, session] = await Promise.all([
    getServicePlans('workshop'),
    getServiceCatalog(),
    getAvailableServiceSlots('workshop'),
    getCustomerSessionContext(),
  ])

  let garageBikes: CustomerGarageBikeOption[] = []
  if (session.status === 'authenticated' && session.customer) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data } = await db
        .from('customer_bikes')
        .select('id, ownership_reference, manufacturer, model, model_year, bike_category, frame_serial_number')
        .eq('customer_id', session.customer.id)
        .order('is_primary', { ascending: false })
        .order('created_at', { ascending: false })

      garageBikes = (data ?? []).map((b: any) => ({
        id: String(b.id),
        ownershipReference: String(b.ownership_reference),
        manufacturer: String(b.manufacturer),
        model: String(b.model),
        modelYear: b.model_year ? Number(b.model_year) : null,
        bikeCategory: String(b.bike_category),
        frameSerialNumber: b.frame_serial_number ? String(b.frame_serial_number) : null,
      }))
    }
  }

  return (
    <div className="pt-[112px] pb-24">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 space-y-10">
        <header className="relative overflow-hidden rounded-[4px] border border-white/10 p-8 sm:p-10 space-y-3">
          <img
            src="/images/login/supplier-workshop.jpg"
            alt="Peak Bikes Chesterfield Workshop"
            className="absolute inset-0 w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#17191B]/90 via-[#17191B]/75 to-[#17191B]/45" />
          <div className="relative z-10 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#E65B27] font-semibold">
              Chesterfield Service Centre
            </p>
            <h1 className="pb-title text-3xl sm:text-5xl text-white">
              Book a Workshop Service
            </h1>
            <p className="text-sm text-[#E5E5E2] max-w-2xl">
              Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD. Select a service plan or repair, pick an available workshop slot or submit a booking request, and link your bike from your Peak Bikes Garage.
            </p>
          </div>
        </header>

        <ServiceBookingFlow
          channel="workshop"
          plans={plans}
          services={services}
          slots={slots}
          initialPlanSlug={sp.plan}
          initialServiceSlug={sp.service}
          customer={session.customer}
          garageBikes={garageBikes}
        />
      </div>
    </div>
  )
}
