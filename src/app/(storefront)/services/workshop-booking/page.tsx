import type { Metadata } from 'next'
import React from 'react'
import { PageHero } from '@/components/layout/PageHero'
import { BookingPage, type BookingQuery } from '@/components/services/BookingPage'
import { WORKSHOP_ADDRESS_LINE } from '@/config/facts'

export const metadata: Metadata = {
  title: 'Book a bike service | Peak Bikes Chesterfield',
  description: 'Book your bike into our Chesterfield workshop. See the price, choose a time and get a confirmation by email.',
  alternates: { canonical: 'https://peakbikes.co.uk/services/workshop-booking' },
}
export const dynamic = 'force-dynamic'

export default async function WorkshopBookingPage({ searchParams }: { searchParams: Promise<BookingQuery> }) {
  return (
    <div className="pb-24">
      <PageHero title="Book the workshop" intro={`Bring your bike to ${WORKSHOP_ADDRESS_LINE}.`}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Workshop', href: '/services' }, { label: 'Book' }]} />
      <div className="wrap pt-10 lg:pt-14"><BookingPage channel="workshop" query={await searchParams} /></div>
    </div>
  )
}
