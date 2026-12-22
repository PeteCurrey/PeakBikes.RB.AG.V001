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
        <header className="relative overflow-hidden rounded-[4px] border border-white/10 p-8 sm:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <img
            src="/images/editorial/components-detail.jpg"
            alt="Mountain bike suspension, disc brake, and drivetrain components"
            className="absolute inset-0 w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#17191B]/90 via-[#17191B]/75 to-[#17191B]/50" />
          <div className="relative z-10 space-y-4">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#2DD4BF] font-semibold">
              Repairs &amp; Maintenance
            </p>
            <h1 className="pb-title text-4xl sm:text-5xl lg:text-6xl text-white max-w-3xl">
              Individual Repairs &amp; Diagnostics
            </h1>
            <p className="text-sm sm:text-base text-[#E5E5E2] max-w-2xl leading-relaxed">
              Every repair lists what it involves, supported bicycle types, whether it is available via Peak Bikes Mobile or strictly at our Chesterfield workshop, and clear parts/labour separation.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap gap-3 shrink-0">
            <Link
              href="/services/workshop-booking"
              className="inline-flex items-center gap-2 rounded-[4px] bg-[#2DD4BF] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A1020] hover:bg-[#5EEAD4] transition-colors"
            >
              Book Workshop
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/mobile-bike-shop/book"
              className="inline-flex items-center gap-2 rounded-[4px] border border-white/30 bg-white/10 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-white/20 transition-colors"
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
