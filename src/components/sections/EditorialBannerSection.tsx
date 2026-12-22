'use client'

import React from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from '@/lib/next-link'

interface CtaAction {
  label: string
  href: string
  variant?: 'primary' | 'outline'
}

interface EditorialBannerSectionProps {
  id?: string
  eyebrow?: string
  headline: string
  copy: string
  image: string
  imageAlt: string
  objectPosition?: string
  align?: 'left' | 'center' | 'right'
  ctas: CtaAction[]
}

export default function EditorialBannerSection({
  id,
  eyebrow,
  headline,
  copy,
  image,
  imageAlt,
  objectPosition = 'object-center',
  align = 'left',
  ctas,
}: EditorialBannerSectionProps) {
  const alignClasses =
    align === 'right'
      ? 'items-end text-right ml-auto'
      : align === 'center'
      ? 'items-center text-center mx-auto'
      : 'items-start text-left'

  return (
    <section
      id={id}
      className="relative w-full min-h-[460px] sm:min-h-[540px] lg:min-h-[600px] flex items-center overflow-hidden bg-[#17191B]"
    >
      {/* Full-width edge-to-edge photography */}
      <img
        src={image}
        alt={imageAlt}
        loading="lazy"
        className={`absolute inset-0 w-full h-full object-cover ${objectPosition}`}
      />

      {/* Restrained directional scrim for text legibility */}
      <div
        aria-hidden="true"
        className={
          align === 'right'
            ? 'absolute inset-0 bg-gradient-to-l from-[#17191B]/85 via-[#17191B]/45 to-transparent'
            : align === 'center'
            ? 'absolute inset-0 bg-[#17191B]/55'
            : 'absolute inset-0 bg-gradient-to-r from-[#17191B]/85 via-[#17191B]/45 to-transparent'
        }
      />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 py-16 sm:py-24">
        <div className={`max-w-xl flex flex-col gap-4 ${alignClasses}`}>
          {eyebrow && (
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#2DD4BF]">
              {eyebrow}
            </span>
          )}
          <h2 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-light tracking-tight text-white leading-[1.06]">
            {headline}
          </h2>
          <p className="text-base sm:text-lg text-[#E5E5E2] leading-relaxed">
            {copy}
          </p>
          <div className={`flex flex-wrap gap-3 pt-2 ${align === 'center' ? 'justify-center' : ''}`}>
            {ctas.map((cta) =>
              cta.variant === 'outline' ? (
                <Link
                  key={cta.label}
                  to={cta.href}
                  className="inline-flex items-center gap-2 rounded-[4px] border border-white/35 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white/20 transition-colors"
                >
                  {cta.label}
                </Link>
              ) : (
                <Link
                  key={cta.label}
                  to={cta.href}
                  className="inline-flex items-center gap-2 rounded-[4px] bg-[#2DD4BF] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#0A1020] hover:bg-[#5EEAD4] transition-colors"
                >
                  {cta.label} <ArrowRight size={14} />
                </Link>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
