import type { Metadata } from 'next'
import React from 'react'
import { redirect } from 'next/navigation'
import { isMobileServiceLive } from '@/config/facts'
import { Link } from '@/lib/next-link'
import { ArrowRight, Wrench } from 'lucide-react'
import { getServiceCatalog, getServiceCategories } from '@/lib/services/catalog'
import { MOBILE_WORKSHOP_MEDIA } from '@/lib/services/mobile-media'
import { MobileWorkshopImage } from '@/components/services/MobileWorkshopImage'
import { RepairsDirectoryClient } from '@/components/services/RepairsDirectoryClient'
import { PageHero } from '@/components/layout/PageHero'

export const metadata: Metadata = {
  title: 'Mobile Bicycle Services & Repairs | Peak Bikes Mobile',
  description:
    'Browse all mobile-capable bicycle servicing and repair work available at your home or workplace via Peak Bikes Mobile.',
  alternates: { canonical: 'https://peakbikes.co.uk/mobile-bike-shop/services' },
}

export const dynamic = 'force-dynamic'

export default async function MobileServicesCataloguePage() {
  if (!isMobileServiceLive()) redirect('/mobile-bike-shop')
  const [categories, mobileServices] = await Promise.all([
    getServiceCategories(),
    getServiceCatalog({ operationMode: 'mobile_capable' }),
  ])

  return (
    <>
      <PageHero
        title="What we do at your door"
        intro="These are the jobs we can do at your home or workplace. Other work is done at our Chesterfield workshop."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Mobile', href: '/mobile-bike-shop' }, { label: 'Services' }]}
        offset={false}
      >
        <Link href="/mobile-bike-shop/book" className="btn btn-primary">Book a mobile service</Link>
        <Link href="/services/repairs" className="btn btn-secondary">See workshop jobs</Link>
      </PageHero>
    <div className="wrap pt-10 lg:pt-14 pb-24 space-y-12">

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MobileWorkshopImage
          asset={MOBILE_WORKSHOP_MEDIA.rearDoorsOpen}
          showCaption
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
        <MobileWorkshopImage
          asset={MOBILE_WORKSHOP_MEDIA.technicianMtb}
          showCaption
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
      </div>

      <RepairsDirectoryClient categories={categories} services={mobileServices} mode="mobile" mobileLive />
    </div>
    </>
  )
}
