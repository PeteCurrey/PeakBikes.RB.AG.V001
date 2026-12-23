'use client'

import React, { useMemo, useState } from 'react'
import { Link } from '@/lib/next-link'
import { ArrowRight, CheckCircle2, Info, MapPin, Wrench } from 'lucide-react'
import {
  SERVICE_BIKE_TYPES,
  formatServiceDuration,
  formatServicePrice,
  type ServiceCatalogItem,
  type ServiceCategory,
} from '@/lib/services/shared'

const BIKE_TYPE_LABELS: Record<string, string> = Object.fromEntries(SERVICE_BIKE_TYPES.map((type) => [type.value, type.label]))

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
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-y border-line py-5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-3.5 py-2 rounded-[2px] border text-sm min-h-[44px] transition-colors ${
              activeCategory === 'all'
                ? 'border-brand bg-brand/15 text-ink'
                : 'border-line text-body hover:text-ink'
            }`}
          >
            All Categories ({services.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.slug)}
              className={`px-3.5 py-2 rounded-[2px] border text-sm min-h-[44px] transition-colors ${
                activeCategory === cat.slug
                  ? 'border-brand bg-brand/15 text-ink'
                  : 'border-line text-body hover:text-ink'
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
                className={`px-3 py-1.5 rounded-[2px] border text-sm min-h-[44px] transition-colors ${
                  operationFilter === opt.id
                    ? 'border-brand bg-brand/15 text-ink'
                    : 'border-line text-muted hover:text-body'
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
        <div className="rounded-[2px] border border-line bg-surface p-10 text-center space-y-4">
          <p className="text-base font-normal text-ink">
            No repairs are currently listed for this filter.
          </p>
          <p className="text-sm text-body max-w-md mx-auto">
            You can still send us a request. Tell us what is wrong and we will reply with a price and a time.
          </p>
          <Link
            href={mode === 'mobile' ? '/mobile-bike-shop/book' : '/services/workshop-booking'}
            className="btn btn-primary"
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
              className="rounded-[2px] border border-line bg-surface p-6 sm:p-8 flex flex-col justify-between gap-6 hover:border-brand/40 transition-colors"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border text-sm ${
                      isMobileCapable
                        ? 'border-brand/40 bg-brand/10 text-brand'
                        : 'border-line bg-sunken text-body'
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

                  <span className="text-sm text-ink">{priceDisplay}</span>
                </div>

                <div>
                  <h2 className="text-xl font-normal text-ink">{svc.name}</h2>
                  <p className="text-sm text-body mt-1.5">{svc.shortDescription}</p>
                </div>

                <details className="border-t border-line pt-1 text-base">
                  <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-brand">What it involves and what is extra</summary>
                  <div className="space-y-2.5 pt-1">
                  {svc.symptomsOrReasons && (
                    <div>
                      <span className="text-muted">
                        When to book:{' '}
                      </span>
                      <span className="text-body">{svc.symptomsOrReasons}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-muted">
                      What it involves:{' '}
                    </span>
                    <span className="text-body">{svc.workInvolves}</span>
                  </div>
                  <div>
                    <span className="text-muted">
                      Bike types:{' '}
                    </span>
                    <span className="text-ink">
                      {svc.supportedBikeTypes.map((type) => BIKE_TYPE_LABELS[type] ?? type).join(', ')}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted">
                      Duration:{' '}
                    </span>
                    <span className="text-body">
                      {formatServiceDuration(svc.estimatedDurationMinutes, svc.isDurationConfirmed)}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-body">
                    <CheckCircle2 className="h-3.5 w-3.5 text-brand shrink-0 mt-0.5" />
                    <span>{svc.partsNote}</span>
                  </div>
                  {svc.limitations && (
                    <div className="flex items-start gap-2 text-amber-800">
                      <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{svc.limitations}</span>
                    </div>
                  )}
                </div>
                </details>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-line">
                <Link
                  href={bookingHref}
                  className="btn btn-secondary"
                >
                  {mode === 'mobile' ? 'Book Mobile Service' : 'Book Workshop'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {mode === 'all' && mobileLive && isMobileCapable && (
                  <Link
                    href={`/mobile-bike-shop/book?service=${encodeURIComponent(svc.slug)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-body hover:text-brand transition-colors"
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
