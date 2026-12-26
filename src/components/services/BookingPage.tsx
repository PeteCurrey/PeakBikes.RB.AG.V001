import React from 'react'
import { BookingForm } from './BookingForm'
import { isWorkshopBookingOpen } from '@/config/facts'
import { Link } from '@/lib/next-link'
import { getServiceCategories, getWorkshopServices } from '@/lib/services/catalog'
import type { ServiceChannel } from '@/lib/services/shared'
import { getFormCustomer } from '@/lib/services/bikes'
import { getEbikeSystems, getWorkshopSettings } from '@/lib/services/slots'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export interface BookingQuery { service?: string | string[]; plan?: string; postcode?: string }

/** Loads everything the booking form needs. Shared by the workshop and mobile pages. */
export async function BookingPage({ channel, query }: { channel: ServiceChannel; query: BookingQuery }) {
  if (channel === 'workshop' && !isWorkshopBookingOpen()) {
    return (
      <p className="text-lg text-body">
        Online booking is not open yet. You can still see <Link href="/services" className="font-semibold text-brand underline">what we do and what it costs</Link>.
      </p>
    )
  }
  const db = createSupabaseServiceClient()
  const unavailable = <p className="text-lg text-body">Online booking is unavailable at the moment. Please try again shortly.</p>
  if (!db) return unavailable
  const [services, categories, { customer, savedBikes }, systems, settings] = await Promise.all([
    getWorkshopServices(), getServiceCategories(), getFormCustomer(db), getEbikeSystems(db), getWorkshopSettings(db).catch(() => null),
  ])
  if (!services?.length || !settings) return unavailable

  return (
    <BookingForm
      channel={channel}
      services={channel === 'mobile' ? services.filter((service) => service.mobile) : services}
      categories={categories}
      ebikeSystems={systems}
      assessmentMinutes={settings.assessmentMinutes}
      initialServices={[query.service ?? [], query.plan ?? []].flat()}
      initialPostcode={query.postcode}
      savedBikes={savedBikes}
      customer={customer}
    />
  )
}
