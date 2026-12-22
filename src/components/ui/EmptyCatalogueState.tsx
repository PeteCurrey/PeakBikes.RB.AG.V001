'use client'

import React from 'react'
import { Link } from '@/lib/next-link'
import { ArrowRight, Compass, Wrench } from 'lucide-react'

interface EmptyCatalogueStateProps {
  heading?: string
  message?: string
  eyebrow?: string
  theme?: 'light' | 'dark'
  showWorkshopCta?: boolean
}

export function EmptyCatalogueState({
  heading = 'Explore the Collection',
  message = 'Our product collection is being prepared. Check back soon as we add our first bikes, components and riding essentials.',
  eyebrow = 'Peak Bikes Catalogue',
  theme = 'light',
  showWorkshopCta = true,
}: EmptyCatalogueStateProps) {
  const isLight = theme === 'light'

  return (
    <section
      aria-label={heading}
      className={
        isLight
          ? 'py-16 sm:py-20 bg-[#F7F7F5] text-[#17191B] border-y border-[#E5E5E2]'
          : 'py-16 sm:py-20 bg-[#0A1020] text-[#F2EEE6] border-y border-white/10'
      }
    >
      <div className="max-w-4xl mx-auto px-6 text-center">
        <div
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-[3px] text-[11px] font-semibold uppercase tracking-[0.18em] mb-4 ${
            isLight
              ? 'bg-[#4A6B4E]/10 border border-[#4A6B4E]/25 text-[#4A6B4E]'
              : 'bg-[#739376]/15 border border-[#739376]/35 text-[#739376]'
          }`}
        >
          <Compass size={13} />
          <span>{eyebrow}</span>
        </div>

        <h2
          className={`text-3xl sm:text-4xl font-light tracking-tight mb-4 ${
            isLight ? 'text-[#17191B]' : 'text-white'
          }`}
        >
          {heading}
        </h2>

        <p
          className={`text-base sm:text-lg font-light max-w-2xl mx-auto leading-relaxed ${
            isLight ? 'text-[#373B3E]' : 'text-[#A9B2C3]'
          }`}
        >
          {message}
        </p>

        {showWorkshopCta && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 rounded-[4px] bg-[#739376] hover:bg-[#87A88A] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A1020] transition-colors"
            >
              <Wrench size={14} />
              <span>Explore Workshop Services</span>
            </Link>
            <Link
              to="/mobile-bike-shop"
              className={`inline-flex items-center gap-2 rounded-[4px] border px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                isLight
                  ? 'border-[#17191B]/25 text-[#17191B] hover:border-[#4A6B4E] hover:text-[#4A6B4E]'
                  : 'border-white/20 text-[#F2EEE6] hover:border-[#739376] hover:text-[#739376]'
              }`}
            >
              <span>Peak Bikes Mobile</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
