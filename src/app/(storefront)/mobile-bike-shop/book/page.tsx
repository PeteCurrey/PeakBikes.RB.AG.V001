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
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-14 pb-24 space-y-10">
      <header className="border-b border-white/10 pb-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <p className="text-[11px] uppercase tracking-[0.2em] text-av-accent">
            Peak Bikes Mobile Booking
          </p>
          <h1 className="pb-title text-3xl sm:text-5xl text-av-ivory">
            Book Your Mobile Service
          </h1>
          <p className="text-sm text-av-mist max-w-2xl">
            Verify your postcode, enter your service address and parking notes, and choose an available appointment slot or submit a booking request.
          </p>
        </div>
        <div className="lg:col-span-5">
          <MobileWorkshopImage
            asset={MOBILE_WORKSHOP_MEDIA.customerHome}
            showCaption
            sizes="(max-width: 1024px) 100vw, 40vw"
          />
        </div>
      </header>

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
  )
}
