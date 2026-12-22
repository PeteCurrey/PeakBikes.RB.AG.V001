import type { Metadata } from 'next'
import React from 'react'
import { Link } from '@/lib/next-link'
import { ArrowRight } from 'lucide-react'
import { getServiceCatalog, getServiceCategories } from '@/lib/services/catalog'
import { RepairsDirectoryClient } from '@/components/services/RepairsDirectoryClient'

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
    <div className="pt-[112px] pb-24">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 space-y-12">
        <header className="border-b border-white/10 pb-10 pt-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-4">
            <p className="text-[11px] uppercase tracking-[0.2em] text-av-accent">
              Repairs &amp; Maintenance
            </p>
            <h1 className="pb-title text-4xl sm:text-5xl lg:text-6xl text-av-ivory max-w-3xl">
              Individual Repairs &amp; Diagnostics
            </h1>
            <p className="text-sm sm:text-base text-av-mist max-w-2xl leading-relaxed">
              Every repair lists what it involves, supported bicycle types, whether it is available via Peak Bikes Mobile or strictly at our Chesterfield workshop, and clear parts/labour separation.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/services/workshop-booking"
              className="inline-flex items-center gap-2 rounded-[2px] bg-av-accent px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-canvas hover:bg-pb-orange-bright transition-colors"
            >
              Book Workshop
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/mobile-bike-shop/book"
              className="inline-flex items-center gap-2 rounded-[2px] border border-white/20 px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-ivory hover:border-av-accent transition-colors"
            >
              Book Mobile
            </Link>
          </div>
        </header>

        <RepairsDirectoryClient categories={categories} services={services} mode="all" />
      </div>
    </div>
  )
}
