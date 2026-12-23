import type { Metadata } from 'next'
import React from 'react'
import { redirect } from 'next/navigation'
import { isMobileServiceLive } from '@/config/facts'
import { Link } from '@/lib/next-link'
import { ArrowRight, CheckCircle2, Info, XCircle } from 'lucide-react'
import {
  formatServiceDuration,
  formatServicePrice,
  getServicePlans,
} from '@/lib/services/catalog'
import { MOBILE_WORKSHOP_MEDIA } from '@/lib/services/mobile-media'
import { MobileWorkshopImage } from '@/components/services/MobileWorkshopImage'

export const metadata: Metadata = {
  title: 'Mobile Service Plans | Peak Bikes Mobile',
  description:
    'Compare our bike service plans at your home or workplace, with what each one includes.',
  alternates: { canonical: 'https://peakbikes.co.uk/mobile-bike-shop/service-plans' },
}

export const dynamic = 'force-dynamic'

export default async function MobileServicePlansPage() {
  if (!isMobileServiceLive()) redirect('/mobile-bike-shop')
  const mobilePlans = await getServicePlans('mobile')

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-14 pb-24 space-y-16">
      <header className="border-b border-white/10 pb-10 space-y-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-av-accent">
          Doorstep Maintenance Tiers
        </p>
        <h1 className="pb-title text-4xl sm:text-5xl text-av-ivory max-w-3xl">
          Mobile Service Plans
        </h1>
        <p className="text-sm sm:text-base text-av-mist max-w-2xl leading-relaxed">
          Each plan covers labour for one visit. Parts are extra, and we ask before we fit them.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MobileWorkshopImage
          asset={MOBILE_WORKSHOP_MEDIA.customerHome}
          showCaption
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
        <MobileWorkshopImage
          asset={MOBILE_WORKSHOP_MEDIA.interiorTools}
          showCaption
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {mobilePlans.map((plan) => (
          <article
            key={plan.id}
            className="rounded-[2px] border border-white/10 bg-[#111A2E]/80 p-8 flex flex-col justify-between gap-6"
          >
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-5">
                <div>
                  <h2 className="text-2xl font-light text-av-ivory">{plan.name}</h2>
                  <p className="text-xs text-av-mist mt-1">{plan.tagline}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm text-av-accent">
                    {formatServicePrice(plan.priceGbp, plan.isPriceConfirmed, plan.pricingMode)}
                  </p>
                  <p className="text-[11px] text-av-graphite mt-0.5">
                    {formatServiceDuration(plan.estimatedDurationMinutes, plan.isDurationConfirmed)}
                  </p>
                </div>
              </div>

              <div className="text-xs space-y-2">
                <p>
                  <span className="uppercase tracking-[0.12em] text-av-graphite">Best for: </span>
                  <span className="text-av-mist">{plan.intendedCustomer}</span>
                </p>
                <p>
                  <span className="uppercase tracking-[0.12em] text-av-graphite">Frequency: </span>
                  <span className="text-av-mist">{plan.recommendedFrequency}</span>
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-[0.14em] text-av-ivory">Included Labour</p>
                <ul className="space-y-1.5">
                  {plan.inclusions.map((inc) => (
                    <li key={inc} className="text-xs text-av-mist flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-av-accent shrink-0 mt-0.5" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-[0.14em] text-av-graphite">Exclusions</p>
                <ul className="space-y-1.5">
                  {plan.exclusions.map((exc) => (
                    <li key={exc} className="text-xs text-av-graphite flex items-start gap-2">
                      <XCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{exc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[2px] border border-white/10 bg-[#060A14]/60 p-3 text-xs text-av-mist flex items-start gap-2">
                <Info className="h-4 w-4 text-av-accent shrink-0 mt-0.5" />
                <span>{plan.labourNote}</span>
              </div>
            </div>

            <Link
              href={`/mobile-bike-shop/book?plan=${encodeURIComponent(plan.slug)}`}
              className="inline-flex items-center justify-center gap-2 rounded-[2px] bg-av-accent px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-canvas hover:bg-pb-orange-bright transition-colors"
            >
              Book {plan.name}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </article>
        ))}
      </div>

    </div>
  )
}
