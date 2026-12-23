'use client'

import React from 'react'
import { Link } from '@/lib/next-link'
import { usePathname } from 'next/navigation'
import { ArrowRight, MapPin } from 'lucide-react'

const MOBILE_NAV_LINKS = [
  { href: '/mobile-bike-shop', label: 'Overview' },
  { href: '/mobile-bike-shop/services', label: 'Services' },
  { href: '/mobile-bike-shop/service-plans', label: 'Service Plans' },
  { href: '/mobile-bike-shop/areas', label: 'Coverage Areas' },
  { href: '/mobile-bike-shop/how-it-works', label: 'How It Works' },
  { href: '/mobile-bike-shop/faq', label: 'FAQs' },
]

export function MobileShopSubnav() {
  const pathname = usePathname()

  return (
    <div className="border-b border-line bg-white">
      <div className="wrap py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
            <MapPin className="h-3.5 w-3.5" />
            Peak Bikes Mobile
          </span>
          <span className="hidden sm:inline text-on-dark-soft">|</span>
          <nav aria-label="Peak Bikes Mobile Navigation" className="flex flex-wrap items-center gap-1 sm:gap-2">
            {MOBILE_NAV_LINKS.map((item) => {
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-2.5 py-1.5 text-sm font-medium tracking-[0.04em] rounded-[4px] transition-colors ${
                    active
                      ? 'bg-night text-white'
                      : 'text-body hover:text-ink hover:bg-page'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href="/services"
            className="hidden md:inline-flex text-sm font-medium text-muted hover:text-ink transition-colors"
          >
            Chesterfield Workshop
          </Link>
          <Link
            href="/mobile-bike-shop/book"
            className="inline-flex items-center gap-2 rounded-[4px] bg-brand px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-brand-dark transition-colors"
          >
            Book Mobile Service
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  )
}
