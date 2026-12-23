'use client'

import React, { useMemo, useState } from 'react'
import { Link } from '@/lib/next-link'
import { ArrowRight, CheckCircle2, Info, MapPin, Wrench } from 'lucide-react'
import {
  formatServiceDuration,
  formatServicePrice,
  type ServiceCatalogItem,
  type ServiceCategory,
} from '@/lib/services/shared'

interface RepairsDirectoryClientProps {
  categories: ServiceCategory[]
  services: ServiceCatalogItem[]
  mode?: 'all' | 'mobile'
  mobileLive?: boolean
}

export function RepairsDirectoryClient({
  categories,
  services,
  mode = 'all',
  mobileLive = false,
}: RepairsDirectoryClientProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [operationFilter, setOperationFilter] = useState<'all' | 'both' | 'workshop_only'>('all')

  const filtered = useMemo(() => {
    return services.filter((s) => {
      if (activeCategory !== 'all' && s.categorySlug !== activeCategory) return false
      if (mode === 'all' && operationFilter !== 'all' && s.operationMode !== operationFilter) {
        return false
      }
      return true
    })
  }, [services, activeCategory, operationFilter, mode])

  return (
    <div className="space-y-8">
      {/* Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-y border-white/10 py-5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-3.5 py-2 rounded-[2px] border text-xs uppercase tracking-[0.12em] transition-colors ${
              activeCategory === 'all'
                ? 'border-av-accent bg-av-accent/15 text-av-ivory'
                : 'border-white/10 text-av-mist hover:text-av-ivory'
            }`}
          >
            All Categories ({services.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.slug)}
              className={`px-3.5 py-2 rounded-[2px] border text-xs uppercase tracking-[0.12em] transition-colors ${
                activeCategory === cat.slug
                  ? 'border-av-accent bg-av-accent/15 text-av-ivory'
                  : 'border-white/10 text-av-mist hover:text-av-ivory'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {mode === 'all' && mobileLive && (
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'all', label: 'All Locations' },
                { id: 'both', label: 'Workshop & Mobile' },
                { id: 'workshop_only', label: 'Workshop Only' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOperationFilter(opt.id)}
                className={`px-3 py-1.5 rounded-[2px] border text-[11px] uppercase tracking-[0.12em] transition-colors ${
                  operationFilter === opt.id
                    ? 'border-av-accent bg-av-accent/15 text-av-ivory'
                    : 'border-white/10 text-av-graphite hover:text-av-mist'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Directory Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-[2px] border border-white/10 bg-[#111A2E]/60 p-10 text-center space-y-4">
          <p className="text-base font-light text-av-ivory">
            No repairs are currently listed for this filter.
          </p>
          <p className="text-xs text-av-mist max-w-md mx-auto">
            You can still send us a request. Tell us what is wrong and we will reply with a price and a time.
          </p>
          <Link
            href={mode === 'mobile' ? '/mobile-bike-shop/book' : '/services/workshop-booking'}
            className="inline-flex items-center gap-2 rounded-[2px] bg-av-accent px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-av-canvas"
          >
            Submit a Booking Request
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((svc) => {
            const isMobileCapable =
              mobileLive &&
              (svc.operationMode === 'both' || svc.operationMode === 'mobile_only') &&
              svc.mobileCapabilityVerified

            const bookingHref =
              mode === 'mobile'
                ? `/mobile-bike-shop/book?service=${encodeURIComponent(svc.slug)}`
                : `/services/workshop-booking?service=${encodeURIComponent(svc.slug)}`

            const priceDisplay =
              mode === 'mobile'
                ? formatServicePrice(svc.mobilePriceGbp, svc.isPriceConfirmed, svc.pricingMode)
                : formatServicePrice(svc.workshopPriceGbp, svc.isPriceConfirmed, svc.pricingMode)

          return (
            <article
              key={svc.id}
              className="rounded-[2px] border border-white/10 bg-[#111A2E]/70 p-6 sm:p-8 flex flex-col justify-between gap-6 hover:border-av-accent/40 transition-colors"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border text-[10px] uppercase tracking-[0.14em] ${
                      isMobileCapable
                        ? 'border-av-accent/40 bg-av-accent/10 text-av-accent'
                        : 'border-white/15 bg-white/5 text-av-mist'
                    }`}
                  >
                    {isMobileCapable ? (
                      <>
                        <MapPin className="h-3 w-3" />
                        Workshop &amp; Mobile
                      </>
                    ) : (
                      <>
                        <Wrench className="h-3 w-3" />
                        Chesterfield Workshop Only
                      </>
                    )}
                  </span>

                  <span className="text-xs text-av-ivory">{priceDisplay}</span>
                </div>

                <div>
                  <h3 className="text-xl font-light text-av-ivory">{svc.name}</h3>
                  <p className="text-sm text-av-mist mt-1.5">{svc.shortDescription}</p>
                </div>

                <div className="space-y-2.5 text-xs border-t border-white/10 pt-4">
                  {svc.symptomsOrReasons && (
                    <div>
                      <span className="uppercase tracking-[0.12em] text-av-graphite">
                        When to book:{' '}
                      </span>
                      <span className="text-av-mist">{svc.symptomsOrReasons}</span>
                    </div>
                  )}
                  <div>
                    <span className="uppercase tracking-[0.12em] text-av-graphite">
                      What it involves:{' '}
                    </span>
                    <span className="text-av-mist">{svc.workInvolves}</span>
                  </div>
                  <div>
                    <span className="uppercase tracking-[0.12em] text-av-graphite">
                      Bike types:{' '}
                    </span>
                    <span className="text-av-ivory uppercase">
                      {svc.supportedBikeTypes.join(' · ')}
                    </span>
                  </div>
                  <div>
                    <span className="uppercase tracking-[0.12em] text-av-graphite">
                      Duration:{' '}
                    </span>
                    <span className="text-av-mist">
                      {formatServiceDuration(svc.estimatedDurationMinutes, svc.isDurationConfirmed)}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-av-mist">
                    <CheckCircle2 className="h-3.5 w-3.5 text-av-accent shrink-0 mt-0.5" />
                    <span>{svc.partsNote}</span>
                  </div>
                  {svc.limitations && (
                    <div className="flex items-start gap-2 text-amber-200/90">
                      <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{svc.limitations}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
                <Link
                  href={bookingHref}
                  className="inline-flex items-center gap-2 rounded-[2px] border border-av-accent/70 bg-av-accent/15 px-4 py-2.5 text-xs uppercase tracking-[0.12em] text-av-ivory hover:bg-av-accent hover:text-av-canvas transition-colors"
                >
                  {mode === 'mobile' ? 'Book Mobile Service' : 'Book Workshop'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {mode === 'all' && mobileLive && isMobileCapable && (
                  <Link
                    href={`/mobile-bike-shop/book?service=${encodeURIComponent(svc.slug)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase tracking-[0.12em] text-av-mist hover:text-av-accent transition-colors"
                  >
                    Or Book Mobile
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </article>
          )
        })}
        </div>
      )}
    </div>
  )
}
