'use client'

import React, { useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  ExternalLink,
  ShieldCheck,
  Tag,
  Wrench,
} from 'lucide-react'
import { Link } from '@/lib/next-link'
import { PageHero } from '@/components/layout/PageHero'
import ProductCard from '@/components/ui/ProductCard.jsx'
import type { CatalogueBrandPageData } from '@/lib/brands/catalogue-brands'

export function ManufacturerBrandView({ brand }: { brand: CatalogueBrandPageData }) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  const visibleProducts =
    selectedCategory === 'all'
      ? brand.products
      : brand.products.filter(
          (p) => (p.category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-') === selectedCategory
        )

  return (
    <div className="min-h-screen bg-page">
      <PageHero
        title={brand.name}
        intro={brand.tagline || brand.editorial.summary}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Brands', href: '/brands' }, { label: brand.name }]}
      >
        {brand.websiteUrl && (
          <a href={brand.websiteUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
            Visit the {brand.name} website <ExternalLink size={15} />
          </a>
        )}
      </PageHero>

      <section id="brand-catalogue" aria-label={`${brand.name} products`} className="wrap py-10 lg:py-16">
        {brand.products.length === 0 ? (
          <div className="rounded border border-line bg-surface p-6 sm:p-10">
            <h2 className="text-2xl font-medium">We have no {brand.name} products to order online at the moment</h2>
            <p className="mt-2 max-w-2xl text-base text-body">Ask us about a part, or book your bike into the workshop.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/services/workshop-booking" className="btn btn-primary">Book a service</Link>
              <Link to="/info/contact" className="btn btn-secondary">Ask about a part</Link>
            </div>
          </div>
        ) : (
          <>
            <h2 className="title-section">{brand.products.length === 1 ? '1 product' : `${brand.products.length} products`}</h2>
            {brand.categories.length > 1 && (
              <div role="group" aria-label="Category" className="mt-5 flex flex-wrap gap-2">
                {[{ slug: 'all', name: 'All' }, ...brand.categories].map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    aria-pressed={selectedCategory === cat.slug}
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`min-h-[44px] rounded-full border px-4 text-sm font-medium ${
                      selectedCategory === cat.slug ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface hover:border-ink'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            )}
            <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
              {visibleProducts.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          </>
        )}
      </section>

      {/* 3. Editorial Buying Guidance, Compatibility & Workshop Backing */}
      <section className="bg-white border-y border-line py-12">
        <div className="wrap grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h2 className="text-2xl font-semibold text-ink">
                Choosing {brand.name}
              </h2>
            </div>

            {brand.editorial.knownFor && (
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-ink">
                  What {brand.name} Is Known For
                </h3>
                <p className="text-sm text-body leading-relaxed">{brand.editorial.knownFor}</p>
              </div>
            )}

            {brand.editorial.buyingGuidance && (
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-ink">
                  Peak Bikes Buying Advice
                </h3>
                <p className="text-sm text-body leading-relaxed">
                  {brand.editorial.buyingGuidance}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-5">
            {brand.editorial.compatibilityNotes.length > 0 && (
              <div className="p-6 rounded-[4px] bg-page border border-line space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Compass size={15} />
                  Compatibility
                </div>
                <ul className="space-y-2">
                  {brand.editorial.compatibilityNotes.map((note) => (
                    <li key={note} className="flex items-start gap-2 text-sm text-body leading-relaxed">
                      <CheckCircle2 size={14} className="text-emerald-700 shrink-0 mt-0.5" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {brand.editorial.workshopNote && (
              <div className="p-6 rounded-[4px] bg-night text-white space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-brand-light">
                  <Wrench size={15} />
                  Chesterfield Workshop &amp; Fitting
                </div>
                <p className="text-sm text-on-dark-soft leading-relaxed">
                  {brand.editorial.workshopNote}
                </p>
                <Link
                  to="/services/workshop-booking"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-light hover:underline"
                >
                  Book Workshop Support <ArrowRight size={13} />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. FAQs */}
      {brand.faqs.length > 0 && (
        <section className="wrap py-12 space-y-6">
          <div>
            <h2 className="text-2xl font-semibold text-ink">Questions about {brand.name}</h2>
          </div>

          <div className="divide-y divide-line rounded-[4px] bg-white border border-line">
            {brand.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx
              return (
                <div key={faq.question} className="p-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left"
                  >
                    <span className="text-sm font-semibold text-ink">{faq.question}</span>
                    <ChevronDown
                      size={16}
                      className={`shrink-0 text-muted transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm text-body leading-relaxed">{faq.answer}</p>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* 5. Related Manufacturers */}
      {brand.relatedBrands.length > 0 && (
        <section className="wrap pb-14 space-y-5">
          <h2 className="text-xl font-semibold text-ink">Related Cycling Brands</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {brand.relatedBrands.map((rel) => (
              <Link
                key={rel.slug}
                to={`/brands/${rel.slug}`}
                className="p-4 rounded-[4px] bg-white border border-line hover:border-brand transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <h3 className="text-sm font-semibold text-ink">{rel.name}</h3>
                  {rel.tagline && <p className="text-sm text-body mt-1">{rel.tagline}</p>}
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-brand">
                  Explore {rel.name} <ArrowRight size={12} />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
