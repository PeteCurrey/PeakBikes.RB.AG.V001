import type { Metadata } from 'next'
import React from 'react'
import { Link } from '@/lib/next-link'
import { ArrowRight } from 'lucide-react'
import { isMobileServiceLive } from '@/config/facts'
import { getServiceCatalog, getServiceCategories } from '@/lib/services/catalog'
import { RepairsDirectoryClient } from '@/components/services/RepairsDirectoryClient'
import { PageHero } from '@/components/layout/PageHero'

export const metadata: Metadata = {
  title: 'Bicycle Repairs & Maintenance Directory | Peak Bikes',
  description:
    'Detailed directory of Peak Bikes bicycle repairs: punctures, brake bleeding, gear indexing, wheel truing, tubeless setup, e-bike mechanicals, and safety checks.',
  alternates: { canonical: 'https://peakbikes.co.uk/services/repairs' },
}

export const dynamic = 'force-dynamic'

export default async function RepairsDirectoryPage() {
  const [categories, services] = await Promise.all([
    getServiceCategories(),
    getServiceCatalog(),
  ])

  return (
    <div className="pb-24">
      <PageHero
        title="Repairs and adjustments"
        intro="See what each job involves and which bikes it suits. Parts are extra unless the job says otherwise."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Workshop', href: '/services' }, { label: 'Repairs' }]}
      >
        <Link href="/services/workshop-booking" className="btn btn-primary">Book a service</Link>
        <Link href="/services/plans" className="btn btn-secondary">See service plans</Link>
      </PageHero>
      <div className="wrap pt-10 lg:pt-14 space-y-12">

        <RepairsDirectoryClient categories={categories} services={services} mode="all" mobileLive={isMobileServiceLive()} />
      </div>
    </div>
  )
}
