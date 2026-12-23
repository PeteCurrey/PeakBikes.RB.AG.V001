import type { Metadata } from 'next'
import React from 'react'
import { Link } from '@/lib/next-link'
import { PageHero } from '@/components/layout/PageHero'
import { JobDirectory } from '@/components/services/JobDirectory'
import { getPartsLinks } from '@/lib/storefront/product-page'
import { getServiceCategories, getWorkshopServices } from '@/lib/services/catalog'

export const metadata: Metadata = {
  title: 'Bike repairs and prices | Peak Bikes Chesterfield',
  description: 'Find a repair by symptom or by name. Brakes, gears, wheels, tyres, bearings and more, with prices and times.',
  alternates: { canonical: 'https://peakbikes.co.uk/services/repairs' },
}
export const dynamic = 'force-dynamic'

export default async function RepairsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [services, categories, partsLinks, { q }] = await Promise.all([getWorkshopServices(), getServiceCategories(), getPartsLinks(), searchParams])
  return (
    <div className="pb-24">
      <PageHero
        title="Repairs and prices"
        intro="Tell us what is wrong, or find the job by name. Prices cover labour. Parts are extra."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Workshop', href: '/services' }, { label: 'Repairs' }]}
      >
        <Link href="/services/workshop-booking" className="btn btn-primary">Book a service</Link>
        <Link href="/services/plans" className="btn btn-secondary">See full services</Link>
      </PageHero>
      <div className="wrap max-w-5xl pt-10 lg:pt-14">
        {services
          ? <JobDirectory services={services} categories={categories} partsLinks={partsLinks} bookingPath="/services/workshop-booking" initialQuery={typeof q === 'string' ? q.slice(0, 80) : ''} />
          : <p className="text-body">Our prices are unavailable at the moment. Please try again shortly.</p>}
      </div>
    </div>
  )
}
