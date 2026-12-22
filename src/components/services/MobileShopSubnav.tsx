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
    <div className="border-b border-[#E5E5E2] bg-white">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E65B27]">
            <MapPin className="h-3.5 w-3.5" />
            Peak Bikes Mobile
          </span>
          <span className="hidden sm:inline text-[#E5E5E2]">|</span>
          <nav aria-label="Peak Bikes Mobile Navigation" className="flex flex-wrap items-center gap-1 sm:gap-2">
            {MOBILE_NAV_LINKS.map((item) => {
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-2.5 py-1.5 text-xs font-medium tracking-[0.04em] rounded-[4px] transition-colors ${
                    active
                      ? 'bg-[#17191B] text-white'
                      : 'text-[#373B3E] hover:text-[#17191B] hover:bg-[#F7F7F5]'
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
            className="hidden md:inline-flex text-[11px] font-medium uppercase tracking-[0.14em] text-[#74787B] hover:text-[#17191B] transition-colors"
          >
            Chesterfield Workshop
          </Link>
          <Link
            href="/mobile-bike-shop/book"
            className="inline-flex items-center gap-2 rounded-[4px] bg-[#E65B27] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#C94A1B] transition-colors"
          >
            Book Mobile Service
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  )
}
