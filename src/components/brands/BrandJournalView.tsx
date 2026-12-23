'use client'

import React, { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from '@/lib/next-link'
import type { BrandEcosystemEntry } from '@/lib/brands/ecosystem'

export function BrandJournalView({ brand }: { brand: BrandEcosystemEntry }) {
  const published = brand.journal.filter((j) => j.status === 'published')
  const categories = ['ALL', ...Array.from(new Set(published.map((j) => j.category)))]
  const [selectedCategory, setSelectedCategory] = useState('ALL')

  const filtered =
    selectedCategory === 'ALL'
      ? published
      : published.filter((j) => j.category === selectedCategory)

  return (
    <div className="pt-[var(--pb-nav-height,112px)] min-h-screen bg-[#F7F7F5] text-[#17191B] pb-20">
      <section className="bg-white border-b border-[#E5E5E2]">
        <div className="max-w-7xl mx-auto px-6 py-10 space-y-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#74787B]">
            <Link to="/" className="hover:text-[#E65B27]">Home</Link>
            <ChevronRight size={12} />
            <Link to="/brands" className="hover:text-[#E65B27]">Brands</Link>
            <ChevronRight size={12} />
            <Link to={`/brands/${brand.slug}`} className="hover:text-[#E65B27]">{brand.name}</Link>
            <ChevronRight size={12} />
            <span className="text-[#17191B] font-medium">Development Journal</span>
          </nav>

          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E65B27]">
            {brand.tagline} · Engineering Log
          </p>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#17191B]">
            ALKOTA Development Journal
          </h1>
          <p className="text-base text-[#373B3E] max-w-2xl leading-relaxed">
            Published engineering notes, design decisions, and R00 baseline milestones from the Project 01 development programme.
          </p>

          <div className="flex flex-wrap gap-2 pt-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold uppercase tracking-wider border transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#17191B] border-[#17191B] text-white'
                    : 'bg-[#F7F7F5] border-[#E5E5E2] text-[#373B3E] hover:border-[#17191B]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-6 py-12 space-y-10">
        {filtered.map((entry) => (
          <article
            key={entry.id}
            id={entry.slug}
            className="rounded-[4px] bg-white border border-[#E5E5E2] overflow-hidden"
          >
            <div className="aspect-[16/8] bg-[#17191B]">
              <img
                src={entry.heroImage}
                alt={entry.heroAlt}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="px-6 sm:px-8 pt-3 text-xs text-[#74787B]">Concept visualisation</p>
            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wider text-[#E65B27]">
                <span>{entry.sequence} · {entry.category}</span>
                <span className="text-[#74787B]">·</span>
                <span className="text-[#74787B]">{entry.date}</span>
                <span className="text-[#74787B]">·</span>
                <span className="text-[#74787B]">By {entry.author}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#17191B]">{entry.title}</h2>
              <p className="text-sm font-medium text-[#373B3E]">{entry.subtitle}</p>
              <div className="space-y-3 pt-2 text-sm text-[#373B3E] leading-relaxed">
                {entry.body.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
