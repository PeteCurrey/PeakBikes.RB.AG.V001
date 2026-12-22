'use client'

import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, Layers, ShieldCheck, SlidersHorizontal, Wrench } from 'lucide-react'
import { Link } from '@/lib/next-link'
import type { BrandEcosystemEntry } from '@/lib/brands/ecosystem'
import { trackBrandEvent } from '@/lib/analytics/brand-events'
import { useCookieConsent } from '@/context/CookieConsentContext'

/**
 * Future True-3D Model Adapter Contract (Directive 019 Section 7)
 * Separates asset source, presentation mode, camera/stage behaviour, and finish configuration
 * so a CAD-derived GLB (`/models/project01-chassis.glb`) can replace the 2.5D photographic stage later.
 */
export interface Project01PresentationAsset {
  mode: '2.5d_photographic' | 'glb_3d'
  glbPath: string | null
  finish: 'glacier' | 'carbon'
}

interface StageConfig {
  id: string
  eyebrow: string
  title: string
  body: string
  image: string
  imageAlt: string
  scale: number
  translateX: string
  objectPosition: string
}

export function Project01CinematicExperience({ brand }: { brand: BrandEcosystemEntry }) {
  const { consent } = useCookieConsent()
  const consentGranted = consent.analytics ?? true

  const [selectedFinish, setSelectedFinish] = useState<'glacier' | 'carbon'>('glacier')
  const [scrollProgress, setScrollProgress] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  const containerRef = useRef<HTMLElement | null>(null)
  const lastTrackedStageRef = useRef<number>(-1)

  const project = brand.flagshipProject
  const activeFinish =
    project.finishes.find((f) => f.id === selectedFinish) || project.finishes[0]

  const bikeOnlyPrimary =
    selectedFinish === 'carbon'
      ? '/images/brands/alkota/project-01/project01-naked-carbon-hero.jpg'
      : '/images/brands/alkota/project-01/project01-glacier-white-hero.jpg'

  const bikeOnlyAlternate =
    selectedFinish === 'carbon'
      ? '/images/brands/alkota/project-01/project01-naked-carbon-hero.jpg'
      : '/images/brands/alkota/project-01/project01-glacier-white.jpg'

  const stages: StageConfig[] = [
    {
      id: 'introduction',
      eyebrow: '01 · Introduction',
      title: 'Project 01 — R00 Platform',
      body: 'Full-carbon all-mountain chassis engineered around 160 mm front and 150 mm rear travel targets.',
      image: bikeOnlyPrimary,
      imageAlt: `${activeFinish.alt} — full side profile`,
      scale: 1,
      translateX: '0%',
      objectPosition: 'object-center',
    },
    {
      id: 'silhouette',
      eyebrow: '02 · Frame & Silhouette',
      title: 'Balanced Proportions',
      body: 'Low-pivot four-bar / Horst-style layout with 63.8° head angle and 485 mm reach on the R00 Large Master.',
      image: bikeOnlyAlternate,
      imageAlt: `${activeFinish.alt} — studio silhouette`,
      scale: 1.08,
      translateX: '1%',
      objectPosition: 'object-center',
    },
    {
      id: 'suspension',
      eyebrow: '03 · Suspension Architecture',
      title: 'Mid-Stroke Support',
      body: 'Linear-progressive leverage curve calibrated for high-speed alpine terrain and neutral braking isolation.',
      image: bikeOnlyPrimary,
      imageAlt: `${activeFinish.alt} — suspension linkage and shock detail`,
      scale: 1.32,
      translateX: '8%',
      objectPosition: 'object-center',
    },
    {
      id: 'components',
      eyebrow: '04 · Component Architecture',
      title: 'Integrated Build Envelope',
      body: 'Planned R00 baseline pairing FOX Factory suspension, Hope Technology brakes, DT Swiss carbon wheels, and SRAM Transmission.',
      image: bikeOnlyAlternate,
      imageAlt: `${activeFinish.alt} — drivetrain, fork, and wheel specification`,
      scale: 1.24,
      translateX: '-6%',
      objectPosition: 'object-center',
    },
    {
      id: 'complete',
      eyebrow: '05 · Complete System',
      title: 'Pre-Production Development',
      body: 'Engineering development in progress ahead of planned 2027 race programme and 2028 production launch.',
      image: bikeOnlyPrimary,
      imageAlt: `${activeFinish.alt} — complete development presentation`,
      scale: 1,
      translateX: '0%',
      objectPosition: 'object-center',
    },
  ]

  useEffect(() => {
    const check = () => {
      setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      setIsMobile(window.innerWidth < 768)
    }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    if (reducedMotion || isMobile) return
    const handleScroll = () => {
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight)
      const progress = Math.max(0, Math.min(1, -rect.top / scrollable))
      setScrollProgress(progress)

      const stageIdx = Math.min(4, Math.floor(progress * 5))
      if (rect.top <= window.innerHeight * 0.7 && lastTrackedStageRef.current === -1) {
        trackBrandEvent(
          'project01_cinematic_start',
          { brand: brand.slug, finish: selectedFinish },
          { onceKey: 'start', consentGranted }
        )
      }
      if (rect.top <= window.innerHeight * 0.5 && stageIdx !== lastTrackedStageRef.current) {
        lastTrackedStageRef.current = stageIdx
        trackBrandEvent(
          'project01_stage_view',
          { brand: brand.slug, stage: stages[stageIdx].id, stageIndex: stageIdx + 1 },
          { onceKey: `stage-${stageIdx}`, consentGranted }
        )
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [reducedMotion, isMobile, brand.slug, selectedFinish, consentGranted])

  const handleFinishChange = (finish: 'glacier' | 'carbon') => {
    setSelectedFinish(finish)
    trackBrandEvent(
      'project01_finish_select',
      { brand: brand.slug, finish },
      { consentGranted }
    )
  }

  // Simplified Mobile / Reduced-Motion Experience
  if (reducedMotion || isMobile) {
    return (
      <section
        aria-label="ALKOTA Project 01 2.5D Visual Presentation"
        className="bg-[#17191B] text-[#F7F7F5] py-14 px-5 border-y border-white/10"
      >
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E65B27]">
                2.5D Photographic Presentation · {project.programmeStatus}
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-white mt-1">
                Project 01 — R00 Development Study
              </h2>
            </div>
            <div className="flex gap-2">
              {project.finishes.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleFinishChange(f.id)}
                  className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold border transition-colors ${
                    selectedFinish === f.id
                      ? 'bg-[#E65B27] border-[#E65B27] text-white'
                      : 'bg-white/5 border-white/20 text-[#E5E5E2]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] border border-white/15 bg-[#0F1113]">
            <img
              src={activeFinish.heroImage}
              alt={activeFinish.alt}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {stages.slice(0, 4).map((s) => (
              <div key={s.id} className="p-4 rounded-[4px] bg-white/5 border border-white/10 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E65B27]">
                  {s.eyebrow}
                </p>
                <h3 className="text-base font-semibold text-white">{s.title}</h3>
                <p className="text-xs text-[#E5E5E2]/80 leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/brands/alkota/project-01/engineering"
              className="inline-flex items-center gap-2 rounded-[4px] bg-[#E65B27] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white"
            >
              Explore Engineering <ArrowRight size={14} />
            </Link>
            <Link
              to="/brands/alkota/project-01/components"
              className="inline-flex items-center gap-2 rounded-[4px] border border-white/25 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white"
            >
              Component Architecture
            </Link>
          </div>
        </div>
      </section>
    )
  }

  const stageIndex = Math.min(4, Math.floor(scrollProgress * 5))
  const currentStage = stages[stageIndex]

  return (
    <section
      ref={containerRef}
      aria-label="ALKOTA Project 01 2.5D Cinematic Experience"
      className="relative bg-[#17191B] text-[#F7F7F5]"
      style={{ height: '300vh' }}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center">
        {/* Background layered 2.5D photographic stage */}
        <div className="absolute inset-0 bg-[#17191B]">
          <img
            key={currentStage.image}
            src={currentStage.image}
            alt={currentStage.imageAlt}
            className={`w-full h-full object-cover transition-all duration-700 ease-out ${currentStage.objectPosition}`}
            style={{
              transform: `scale(${currentStage.scale}) translateX(${currentStage.translateX})`,
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#17191B]/92 via-[#17191B]/55 to-[#17191B]/20"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#17191B]/85 via-transparent to-[#17191B]/45"
          />
        </div>

        {/* Foreground Content */}
        <div className="relative z-20 w-full max-w-7xl mx-auto px-6 lg:px-10 h-full flex flex-col justify-between py-24">
          {/* Top Bar: Status + Finish Selector */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#E65B27]">
              <Layers size={14} />
              <span>2.5D Photographic Study · {project.programmeStatus}</span>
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
                  className={`px-3 py-1.5 rounded-[3px] text-xs font-semibold transition-colors ${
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

          {/* Left Narrative Card */}
          <div className="max-w-xl space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E65B27]">
              {currentStage.eyebrow}
            </p>
            <h2 className="text-4xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.06]">
              {currentStage.title}
            </h2>
            <p className="text-base sm:text-lg text-[#E5E5E2] leading-relaxed">
              {currentStage.body}
            </p>

            {stageIndex === 2 && (
              <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                <div className="p-3.5 rounded-[4px] bg-white/10 backdrop-blur-sm border border-white/15">
                  <SlidersHorizontal size={14} className="text-[#E65B27] mb-1.5" />
                  <div className="font-semibold text-white">160 mm / 150 mm</div>
                  <div className="text-[#E5E5E2]/75">R00 Development Targets</div>
                </div>
                <div className="p-3.5 rounded-[4px] bg-white/10 backdrop-blur-sm border border-white/15">
                  <ShieldCheck size={14} className="text-[#E65B27] mb-1.5" />
                  <div className="font-semibold text-white">Four-Bar Horst</div>
                  <div className="text-[#E5E5E2]/75">Low-pivot kinematics</div>
                </div>
              </div>
            )}

            {stageIndex === 4 && (
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/brands/alkota/project-01/engineering"
                  onClick={() =>
                    trackBrandEvent('brand_cta_click', { brand: brand.slug, target: 'engineering' }, { consentGranted })
                  }
                  className="inline-flex items-center gap-2 rounded-[4px] bg-[#E65B27] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#C94A1B] transition-colors"
                >
                  Explore Engineering <ArrowRight size={14} />
                </Link>
                <Link
                  to="/brands/alkota/project-01/components"
                  onClick={() =>
                    trackBrandEvent('brand_cta_click', { brand: brand.slug, target: 'components' }, { consentGranted })
                  }
                  className="inline-flex items-center gap-2 rounded-[4px] border border-white/30 bg-white/10 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white/20 transition-colors"
                >
                  <Wrench size={14} /> Component Architecture
                </Link>
              </div>
            )}
          </div>

          {/* Bottom Stage Progress */}
          <div className="w-full flex items-center justify-between text-xs text-white/60 pt-4 border-t border-white/15">
            <div className="flex items-center gap-5 overflow-x-auto hide-scrollbar">
              {stages.map((s, idx) => (
                <span
                  key={s.id}
                  className={`whitespace-nowrap font-medium tracking-wider uppercase transition-colors ${
                    stageIndex === idx ? 'text-white' : 'text-white/40'
                  }`}
                >
                  {s.eyebrow}
                </span>
              ))}
            </div>
            <span className="font-mono text-white/75 shrink-0">{Math.round(scrollProgress * 100)}%</span>
          </div>
        </div>
      </div>
    </section>
  )
}
