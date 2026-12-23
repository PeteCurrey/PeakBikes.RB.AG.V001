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
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-14 pb-24 space-y-12">
      <header className="border-b border-white/10 pb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-4">
          <p className="text-[11px] uppercase tracking-[0.2em] text-av-accent">
            Mobile Service Catalogue
          </p>
          <h1 className="pb-title text-4xl sm:text-5xl text-av-ivory max-w-3xl">
            Services Delivered to Your Door
          </h1>
          <p className="text-sm sm:text-base text-av-mist max-w-2xl leading-relaxed">
            These are the jobs we can do at your home or workplace. Other work is done at our Chesterfield workshop.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            href="/mobile-bike-shop/book"
            className="inline-flex items-center gap-2 rounded-[2px] bg-av-accent px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-canvas hover:bg-pb-orange-bright transition-colors"
          >
            Book Mobile Service
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/services/repairs"
            className="inline-flex items-center gap-2 rounded-[2px] border border-white/20 px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-ivory hover:border-av-accent transition-colors"
          >
            <Wrench className="h-3.5 w-3.5" />
            View Workshop-Only Work
          </Link>
        </div>
      </header>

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
  )
}
