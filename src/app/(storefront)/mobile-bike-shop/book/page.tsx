import type { Metadata } from 'next'
import React from 'react'
import { redirect } from 'next/navigation'
import { PageHero } from '@/components/layout/PageHero'
import { BookingPage, type BookingQuery } from '@/components/services/BookingPage'
import { isMobileServiceLive } from '@/config/facts'

export const metadata: Metadata = {
  title: 'Book a mobile bike service | Peak Bikes',
  description: 'Book a bike service at your home or workplace, in the postcodes we visit around Chesterfield.',
  alternates: { canonical: 'https://peakbikes.co.uk/mobile-bike-shop/book' },
}
export const dynamic = 'force-dynamic'

export default async function MobileBookingPage({ searchParams }: { searchParams: Promise<BookingQuery> }) {
  if (!isMobileServiceLive()) redirect('/mobile-bike-shop')
  return (
    <div className="pb-24">
      <PageHero title="Book a mobile service" intro="We come to your home or workplace. The call-out fee is charged once for each visit." offset={false}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Mobile', href: '/mobile-bike-shop' }, { label: 'Book' }]} />
      <div className="wrap pt-10 lg:pt-14"><BookingPage channel="mobile" query={await searchParams} /></div>
    </div>
  )
}
