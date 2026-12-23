'use client'

import { ConceptLabel } from '@/components/ui/ConceptLabel'
import React from 'react'
import { ArrowRight, ChevronDown, ChevronRight, Compass, Wrench } from 'lucide-react'
import { Link } from '@/lib/next-link'
import type { BrandEcosystemEntry } from '@/lib/brands/ecosystem'
import { Project01CinematicExperience } from './Project01CinematicExperience'
import { Project01InterestForm } from './Project01InterestForm'
import { Photo } from '@/components/ui/Photo'

export function Project01FlagshipView({ brand }: { brand: BrandEcosystemEntry }) {
  const project = brand.flagshipProject
  const leadFinish = project.finishes[0]

  return (
    <div className="bg-page text-ink">
      {/* 1. Full-Width Flagship Hero */}
      <section className="relative min-h-[88vh] w-full flex items-center overflow-hidden bg-night">
        <Photo
          src={leadFinish.heroImage}
          alt={leadFinish.alt}
          className="absolute inset-0 w-full h-full object-cover object-center"
          sizes="100vw"
          priority
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-night/95 via-night/80 to-night/40 lg:via-night/65 lg:to-night/10"
        />
        <ConceptLabel className="bottom-4 right-4" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-32 pb-20 w-full">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-white mb-6">
            <Link to="/" className="hover:text-white">Home</Link>
            <ChevronRight size={12} />
            <Link to="/brands" className="hover:text-white">Brands</Link>
            <ChevronRight size={12} />
            <Link to={`/brands/${brand.slug}`} className="hover:text-white">{brand.name}</Link>
            <ChevronRight size={12} />
            <span className="text-white font-medium">{project.name}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-3 mb-4">
            <img
              src={brand.logoLight}
              alt={brand.name}
              className="h-7 w-auto object-contain brightness-0 invert"
            />
            <span className="px-2.5 py-1 rounded-[3px] bg-alkota-dark text-white text-xs font-semibold uppercase tracking-wider">
              {project.codeName} · {project.programmeStatus}
            </span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight text-white max-w-3xl leading-[1.04]">
            {project.headline}
          </h1>
          <p className="text-base sm:text-lg text-on-dark-soft max-w-xl mt-5 leading-relaxed">
            {project.summary}
          </p>

          <div className="mt-8 flex flex-wrap gap-3.5">
            <a
              href="#register-interest"
              className="inline-flex items-center gap-2 rounded-[4px] bg-alkota-dark px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-alkota-dark transition-colors"
            >
              Register Interest <ArrowRight size={14} />
            </a>
            <Link
              to={`/brands/${brand.slug}/${project.slug}/engineering`}
              className="inline-flex items-center gap-2 rounded-[4px] border border-white/35 bg-white/10 backdrop-blur-sm px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white/20 transition-colors"
            >
              Explore Engineering
            </Link>
          </div>

          <div className="mt-12 inline-flex items-center gap-2 text-xs uppercase tracking-widest text-white">
            <ChevronDown size={15} className="text-white" />
            <span>Scroll to explore Project 01</span>
          </div>
        </div>
      </section>

      {/* 2. Scroll-Driven 2.5D Cinematic Experience */}
      <Project01CinematicExperience brand={brand} />

      {/* 3. Development Programme Milestones */}
      <section className="py-16 bg-white border-b border-line">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-alkota-dark mb-1">
                Programme Roadmap
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-ink">
                Development Status &amp; Milestones
              </h2>
            </div>
            <div className="flex gap-3">
              <Link
                to={`/brands/${brand.slug}/${project.slug}/engineering`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-alkota-dark hover:underline"
              >
                <Compass size={14} /> Engineering Overview
              </Link>
              <Link
                to={`/brands/${brand.slug}/${project.slug}/components`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink hover:text-alkota"
              >
                <Wrench size={14} /> Component Architecture
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {project.milestones.map((m) => (
              <div key={m.label} className="p-5 rounded-[4px] bg-page border border-line space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-alkota-dark">
                  {m.status} · {m.timeline}
                </span>
                <h3 className="text-base font-semibold text-ink">{m.label}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Pre-Production Interest Registration (No Checkout / No Invented Pricing) */}
      <section id="register-interest" className="py-16 sm:py-20">
        <div className="max-w-3xl mx-auto px-6">
          <div className="rounded-[4px] bg-white border border-line p-7 sm:p-10 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-alkota-dark">
                Pre-Production Programme
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-ink">
                Register Interest in Project 01
              </h2>
              <p className="text-sm text-body leading-relaxed">
                Project 01 is currently in R00 engineering development. Retail pricing, production specifications, and delivery dates are not yet confirmed. Register your interest to receive programme updates or ask our team a technical question.
              </p>
            </div>

            <Project01InterestForm brandSlug={brand.slug} />
          </div>
        </div>
      </section>
    </div>
  )
}
