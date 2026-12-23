'use client'

import React from 'react'
import { ArrowRight, ChevronRight, ShieldAlert } from 'lucide-react'
import { Link } from '@/lib/next-link'
import type { BrandEcosystemEntry } from '@/lib/brands/ecosystem'

export function Project01EngineeringView({ brand }: { brand: BrandEcosystemEntry }) {
  const project = brand.flagshipProject

  return (
    <div className="pt-[var(--nav-height)] min-h-screen bg-page text-ink pb-20">
      {/* Header */}
      <section className="bg-white border-b border-line">
        <div className="max-w-7xl mx-auto px-6 py-10 space-y-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted">
            <Link to="/" className="hover:text-alkota">Home</Link>
            <ChevronRight size={12} />
            <Link to="/brands" className="hover:text-alkota">Brands</Link>
            <ChevronRight size={12} />
            <Link to={`/brands/${brand.slug}`} className="hover:text-alkota">{brand.name}</Link>
            <ChevronRight size={12} />
            <Link to={`/brands/${brand.slug}/${project.slug}`} className="hover:text-alkota">{project.name}</Link>
            <ChevronRight size={12} />
            <span className="text-ink font-medium">Engineering</span>
          </nav>

          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-alkota-dark">
            {project.codeName} · {project.programmeStatus}
          </p>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-ink">
            Project 01 Engineering Overview
          </h1>
          <p className="text-base text-body max-w-2xl leading-relaxed">
            The first complete design for Project 01, as published by ALKOTA. These are targets and may change after testing.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-12 space-y-12">
        {/* Baseline Notice */}
        <div className="p-4 rounded-[4px] bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start gap-3">
          <ShieldAlert size={16} className="shrink-0 mt-0.5 text-amber-700" />
          <div>
            <strong>Still in development.</strong> ALKOTA has not published test results or a frame weight, and its geometry is not final.
          </div>
        </div>

        {/* R00 targets */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-ink">Frame, Suspension &amp; Materials</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {project.specs.map((spec) => (
              <div key={spec.id} className="p-5 rounded-[4px] bg-white border border-line space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                    {spec.category}
                  </span>
                  <span className="px-2 py-0.5 rounded-[3px] bg-page border border-line text-xs font-semibold uppercase tracking-wider text-alkota-dark">
                    {spec.statusLabel}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-ink">{spec.label}</h3>
                  <span className="text-lg font-semibold text-ink">
                    {spec.value} {spec.unit || ''}
                  </span>
                </div>
                <p className="text-xs text-body leading-relaxed">{spec.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Standards & Interfaces */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-ink">Standards &amp; Interfaces</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {project.standards.map((st) => (
              <div key={st.label} className="p-4 rounded-[4px] bg-white border border-line space-y-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {st.label}
                </div>
                <div className="text-sm font-semibold text-ink">{st.value}</div>
                <div className="text-xs text-alkota-dark font-medium">{st.status}</div>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link
            to={`/brands/${brand.slug}/${project.slug}/components`}
            className="inline-flex items-center gap-2 rounded-[4px] bg-alkota-dark px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-alkota-dark transition-colors"
          >
            Explore Component Architecture <ArrowRight size={14} />
          </Link>
          <Link
            to={`/brands/${brand.slug}/${project.slug}#register-interest`}
            className="inline-flex items-center gap-2 rounded-[4px] border border-line bg-white px-5 py-3 text-xs font-semibold uppercase tracking-wider text-ink hover:border-ink"
          >
            Register Interest
          </Link>
        </div>
      </div>
    </div>
  )
}
