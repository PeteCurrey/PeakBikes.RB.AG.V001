import type { Metadata } from 'next'
import React from 'react'
import { redirect } from 'next/navigation'
import { isMobileServiceLive } from '@/config/facts'
import { getCustomerSessionContext } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { getServiceCatalog, getServicePlans } from '@/lib/services/catalog'
import { getAvailableServiceSlots } from '@/lib/services/bookings'
import { MOBILE_WORKSHOP_MEDIA } from '@/lib/services/mobile-media'
import { MobileWorkshopImage } from '@/components/services/MobileWorkshopImage'
import {
  ServiceBookingFlow,
  type CustomerGarageBikeOption,
} from '@/components/services/ServiceBookingFlow'
import { PageHero } from '@/components/layout/PageHero'

export const metadata: Metadata = {
  title: 'Book Mobile Bike Service | Peak Bikes Mobile',
  description:
    'Book a mobile bicycle service or repair at your home or workplace within Peak Bikes Mobile coverage areas.',
  alternates: { canonical: 'https://peakbikes.co.uk/mobile-bike-shop/book' },
}

export const dynamic = 'force-dynamic'

export default async function MobileBookingPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; service?: string; postcode?: string }>
}) {
  if (!isMobileServiceLive()) redirect('/mobile-bike-shop')
  const sp = await searchParams
  const [plans, services, slots, session] = await Promise.all([
    getServicePlans('mobile'),
    getServiceCatalog({ operationMode: 'mobile_capable' }),
    getAvailableServiceSlots('mobile'),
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
    <>
      <PageHero
        title="Book a mobile service"
        intro="Check your postcode, tell us where to park, then pick a free slot or send us a request."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Mobile', href: '/mobile-bike-shop' }, { label: 'Book' }]}
        offset={false}
      />
    <div className="wrap pt-10 lg:pt-14 pb-24 space-y-10">

      <ServiceBookingFlow
        channel="mobile"
        plans={plans}
        services={services}
        slots={slots}
        initialPlanSlug={sp.plan}
        initialServiceSlug={sp.service}
        initialPostcode={sp.postcode}
        customer={session.customer}
        garageBikes={garageBikes}
      />
    </div>
    </>
  )
}
