'use client'

import React from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from '@/lib/next-link'
import type { MediaAsset } from '@/data/media'

export interface EditorialImageCardProps {
  title: string
  description: string
  href: string
  media: MediaAsset
  eyebrow?: string
  variant?: 'overlay-feature' | 'overlay-landscape' | 'split-editorial'
  className?: string
  priority?: boolean
}

/**
 * Reusable Carbotronics-inspired editorial navigation card.
 * Supports full-bleed photographic overlay tiles (feature & landscape)
 * and clean split image-above-copy platform cards with zero SaaS clutter.
 */
export function EditorialImageCard({
  title,
  description,
  href,
  media,
  eyebrow,
  variant = 'overlay-landscape',
  className = '',
  priority = false,
}: EditorialImageCardProps) {
  if (variant === 'split-editorial') {
    return (
      <Link
        to={href}
        className={`group flex flex-col bg-white border border-[#E5E5E2] rounded-[2px] overflow-hidden hover:border-[#17191B] transition-colors ${className}`}
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#17191B]">
          <img
            src={media.src}
            alt={media.alt}
            width={media.width}
            height={media.height}
            loading={priority ? 'eager' : 'lazy'}
            className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        </div>
        <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            {eyebrow && (
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#4A6B4E]">
                {eyebrow}
              </p>
            )}
            <h3 className="text-xl sm:text-2xl font-light tracking-tight text-[#17191B] group-hover:text-[#4A6B4E] transition-colors">
              {title}
            </h3>
            <p className="text-sm text-[#373B3E] leading-relaxed">{description}</p>
          </div>
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#17191B] group-hover:text-[#4A6B4E] transition-colors">
            Explore Platform
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        </div>
      </Link>
    )
  }

  const isFeature = variant === 'overlay-feature'

  return (
    <Link
      to={href}
      className={`group relative overflow-hidden rounded-[2px] bg-[#17191B] flex flex-col justify-end ${
        isFeature ? 'min-h-[380px] sm:min-h-[460px] lg:min-h-[540px] p-7 sm:p-10' : 'min-h-[260px] sm:min-h-[280px] p-6 sm:p-7'
      } ${className}`}
    >
      <img
        src={media.src}
        alt={media.alt}
        width={media.width}
        height={media.height}
        loading={priority ? 'eager' : 'lazy'}
        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#17191B]/90 via-[#17191B]/35 to-[#17191B]/10 group-hover:from-[#17191B]/85 transition-opacity duration-500"
      />
      <div className="relative z-10 flex items-end justify-between gap-4">
        <div className="max-w-lg space-y-1.5">
          {eyebrow && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D9E2D4]">
              {eyebrow}
            </p>
          )}
          <h3
            className={`font-extralight tracking-tight text-white group-hover:text-[#D9E2D4] transition-colors ${
              isFeature ? 'text-3xl sm:text-4xl lg:text-5xl' : 'text-xl sm:text-2xl'
            }`}
          >
            {title}
          </h3>
          <p className={`text-[#E5E5E2]/90 leading-relaxed ${isFeature ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'}`}>
            {description}
          </p>
        </div>
        <span
          aria-hidden="true"
          className="shrink-0 w-9 h-9 rounded-[2px] border border-white/25 bg-white/10 flex items-center justify-center text-white group-hover:bg-[#739376] group-hover:border-[#739376] group-hover:text-[#0A1020] transition-colors"
        >
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  )
}
