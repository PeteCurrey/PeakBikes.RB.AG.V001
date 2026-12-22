'use client'

import React, { useState } from 'react'
import { ArrowRight, Layers, ShieldCheck, SlidersHorizontal, Wrench } from 'lucide-react'
import { Link } from '@/lib/next-link'
import type { BrandEcosystemEntry } from '@/lib/brands/ecosystem'
import { trackBrandEvent } from '@/lib/analytics/brand-events'
import { useCookieConsent } from '@/context/CookieConsentContext'

/**
 * Future True-3D Model Adapter Contract (Directive 019 Section 7)
 * Separates asset source, presentation mode, camera/stage behaviour, and finish configuration
 * so a CAD-derived GLB (`/models/project01-chassis.glb`) can replace the static photographic stage later.
 */
export interface Project01PresentationAsset {
  mode: '2.5d_photographic' | 'glb_3d'
  glbPath: string | null
  finish: 'glacier' | 'carbon'
}

export function Project01CinematicExperience({ brand }: { brand: BrandEcosystemEntry }) {
  const { consent } = useCookieConsent()
  const consentGranted = consent.analytics ?? true

  const [selectedFinish, setSelectedFinish] = useState<'glacier' | 'carbon'>('glacier')

  const project = brand.flagshipProject
  const activeFinish =
    project.finishes.find((f) => f.id === selectedFinish) || project.finishes[0]

  const bikeOnlyImage =
    selectedFinish === 'carbon'
      ? '/images/brands/alkota/project-01/project01-naked-carbon-hero.jpg'
      : '/images/brands/alkota/project-01/project01-glacier-white-hero.jpg'

  const handleFinishChange = (finish: 'glacier' | 'carbon') => {
    setSelectedFinish(finish)
    trackBrandEvent(
      'project01_finish_select',
      { brand: brand.slug, finish },
      { consentGranted }
    )
  }

  return (
    <section
      aria-label="ALKOTA Project 01 Visual Presentation"
      className="relative bg-[#17191B] text-[#F7F7F5] min-h-[82vh] w-full overflow-hidden flex flex-col justify-between"
    >
      {/* Static bike-only photographic background */}
      <div className="absolute inset-0 bg-[#17191B]">
        <img
          src={bikeOnlyImage}
          alt={activeFinish.alt}
          className="w-full h-full object-cover object-center"
          loading="lazy"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#17191B]/90 via-[#17191B]/45 to-[#17191B]/15"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#17191B]/85 via-transparent to-[#17191B]/45"
        />
      </div>

      {/* Foreground Content — Full-width editorial spacing */}
      <div className="relative z-20 w-full flex-1 px-6 sm:px-12 lg:px-16 py-12 sm:py-16 lg:py-20 flex flex-col justify-between gap-16 sm:gap-24">
        {/* Top Bar: Status + Finish Selector */}
        <div className="w-full flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[#E65B27]">
            <Layers size={14} />
            <span>{project.codeName} · {project.programmeStatus}</span>
          </div>

          <div className="flex items-center gap-2 bg-[#17191B]/80 backdrop-blur-md p-1.5 rounded-[4px] border border-white/15">
            <span className="text-[11px] uppercase tracking-wider text-[#E5E5E2]/70 px-2">
              Finish:
            </span>
            {project.finishes.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFinishChange(f.id)}
                className={`px-3 py-1.5 rounded-[3px] text-xs font-medium transition-colors ${
                  selectedFinish === f.id
                    ? 'bg-[#E65B27] text-white'
                    : 'text-[#E5E5E2] hover:bg-white/10'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Editorial Row: Narrative left, Specs & CTAs spaced cleanly */}
        <div className="w-full flex flex-col lg:flex-row lg:items-end justify-between gap-10 lg:gap-16">
          <div className="max-w-2xl space-y-5">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#E65B27]">
              ALKOTA · {activeFinish.label}
            </p>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extralight tracking-tight text-white leading-[1.04]">
              Project 01 — R00 Platform
            </h2>
            <p className="font-body text-base sm:text-lg font-extralight text-[#E5E5E2] leading-relaxed max-w-xl">
              Full-carbon all-mountain chassis engineered around 160 mm front and 150 mm rear travel targets, a low-pivot four-bar layout, and 63.8° head angle.
            </p>
          </div>

          <div className="flex flex-col gap-5 lg:items-end shrink-0">
            <div className="grid grid-cols-2 gap-4 text-xs w-full sm:w-auto sm:min-w-[340px]">
              <div className="p-4 rounded-[4px] bg-white/10 backdrop-blur-sm border border-white/15">
                <SlidersHorizontal size={14} className="text-[#E65B27] mb-2" />
                <div className="font-light text-sm text-white">160 mm / 150 mm</div>
                <div className="text-[#E5E5E2]/75 mt-0.5">R00 Development Targets</div>
              </div>
              <div className="p-4 rounded-[4px] bg-white/10 backdrop-blur-sm border border-white/15">
                <ShieldCheck size={14} className="text-[#E65B27] mb-2" />
                <div className="font-light text-sm text-white">Four-Bar Horst</div>
                <div className="text-[#E5E5E2]/75 mt-0.5">Low-pivot kinematics</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/brands/alkota/project-01/engineering"
                onClick={() =>
                  trackBrandEvent('brand_cta_click', { brand: brand.slug, target: 'engineering' }, { consentGranted })
                }
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#E65B27] px-6 py-3.5 text-xs font-medium uppercase tracking-wider text-white hover:bg-[#C94A1B] transition-colors"
              >
                Explore Engineering <ArrowRight size={14} />
              </Link>
              <Link
                to="/brands/alkota/project-01/components"
                onClick={() =>
                  trackBrandEvent('brand_cta_click', { brand: brand.slug, target: 'components' }, { consentGranted })
                }
                className="inline-flex items-center gap-2 rounded-[4px] border border-white/30 bg-white/10 px-6 py-3.5 text-xs font-medium uppercase tracking-wider text-white hover:bg-white/20 transition-colors"
              >
                <Wrench size={14} /> Component Architecture
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
