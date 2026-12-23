'use client'

import React, { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from '@/lib/next-link'
import type { BrandEcosystemEntry } from '@/lib/brands/ecosystem'
import { Photo } from '@/components/ui/Photo'

export function BrandJournalView({ brand }: { brand: BrandEcosystemEntry }) {
  const published = brand.journal.filter((j) => j.status === 'published')
  const categories = ['ALL', ...Array.from(new Set(published.map((j) => j.category)))]
  const [selectedCategory, setSelectedCategory] = useState('ALL')

  const filtered =
    selectedCategory === 'ALL'
      ? published
      : published.filter((j) => j.category === selectedCategory)

  return (
    <div className="pt-[var(--nav-height)] min-h-screen bg-page text-ink pb-20">
      <section className="bg-white border-b border-line">
        <div className="max-w-7xl mx-auto px-6 py-10 space-y-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-muted">
            <Link to="/" className="hover:text-alkota">Home</Link>
            <ChevronRight size={12} />
            <Link to="/brands" className="hover:text-alkota">Brands</Link>
            <ChevronRight size={12} />
            <Link to={`/brands/${brand.slug}`} className="hover:text-alkota">{brand.name}</Link>
            <ChevronRight size={12} />
            <span className="text-ink font-medium">Development Journal</span>
          </nav>

          <p className="text-sm font-semibold text-alkota-dark">
            {brand.tagline} · Engineering Log
          </p>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-ink">
            ALKOTA Development Journal
          </h1>
          <p className="text-base text-body max-w-2xl leading-relaxed">
            Published engineering notes, design decisions, and R00 baseline milestones from the Project 01 development programme.
          </p>

          <div className="flex flex-wrap gap-2 pt-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-[4px] text-sm font-semibold border transition-colors ${
                  selectedCategory === cat
                    ? 'bg-night border-ink text-white'
                    : 'bg-page border-line text-body hover:border-ink'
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
            className="rounded-[4px] bg-white border border-line overflow-hidden"
          >
            <div className="aspect-[16/8] bg-night">
              <Photo
                src={entry.heroImage}
                alt={entry.heroAlt}
                className="w-full h-full object-cover"
                sizes="(max-width: 1023px) 100vw, 50vw"
              />
            </div>
            <p className="px-6 sm:px-8 pt-3 text-sm text-muted">Concept visualisation</p>
            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-alkota-dark">
                <span>{entry.sequence} · {entry.category}</span>
                <span className="text-muted">·</span>
                <span className="text-muted">{entry.date}</span>
                <span className="text-muted">·</span>
                <span className="text-muted">By {entry.author}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-ink">{entry.title}</h2>
              <p className="text-sm font-medium text-body">{entry.subtitle}</p>
              <div className="space-y-3 pt-2 text-sm text-body leading-relaxed">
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
