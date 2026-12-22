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
import type { CatalogueBrandPageData } from '@/lib/brands/catalogue-brands'

export function ManufacturerBrandView({ brand }: { brand: CatalogueBrandPageData }) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  const isDark = brand.visualTheme === 'dark'
  const visibleProducts =
    selectedCategory === 'all'
      ? brand.products
      : brand.products.filter(
          (p) => (p.category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-') === selectedCategory
        )

  const kindLabel =
    brand.brandKind === 'house'
      ? 'Peak Bikes House Brand'
      : 'Manufacturer Stockist'

  return (
    <div className="pt-[var(--pb-nav-height,112px)] min-h-screen bg-[#F7F7F5] text-[#17191B]">
      {/* 1. Brand Hero — Visually Differentiated by Palette & Theme */}
      <section
        style={{
          backgroundColor: isDark ? brand.palette.primary : brand.palette.surface,
          color: isDark ? '#FFFFFF' : '#17191B',
        }}
        className="relative border-b border-[#E5E5E2]/30 overflow-hidden"
      >
        {brand.heroImageUrl && (
          <>
            <img
              src={brand.heroImageUrl}
              alt={brand.heroAlt}
              className="absolute inset-0 w-full h-full object-cover opacity-25"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-transparent"
            />
          </>
        )}

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <nav
            aria-label="Breadcrumb"
            className={`flex items-center gap-2 text-xs mb-6 ${isDark ? 'text-white/70' : 'text-[#74787B]'}`}
          >
            <Link to="/" className="hover:underline">Home</Link>
            <ChevronRight size={12} />
            <Link to="/brands" className="hover:underline">Brands</Link>
            <ChevronRight size={12} />
            <span className={isDark ? 'text-white font-medium' : 'text-[#17191B] font-medium'}>
              {brand.name}
            </span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  style={{ backgroundColor: brand.palette.accent }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[3px] text-[11px] font-semibold uppercase tracking-wider text-white"
                >
                  <ShieldCheck size={13} /> {kindLabel}
                </span>
                {brand.disciplines.slice(0, 4).map((disc) => (
                  <span
                    key={disc}
                    className={`px-2.5 py-1 rounded-[3px] text-[11px] font-medium border ${
                      isDark
                        ? 'border-white/20 bg-white/10 text-white/90'
                        : 'border-[#E5E5E2] bg-white text-[#373B3E]'
                    }`}
                  >
                    {disc}
                  </span>
                ))}
              </div>

              {brand.logoUrl && (
                <div className="inline-flex items-center px-3.5 py-2 rounded-[4px] bg-white/95 border border-[#E5E5E2] w-fit">
                  <img
                    src={brand.logoUrl}
                    alt={`${brand.name} logo`}
                    className="h-8 sm:h-10 w-auto max-w-[180px] object-contain"
                  />
                </div>
              )}

              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08]">
                {brand.name}
              </h1>

              {brand.tagline && (
                <p
                  style={{ color: isDark ? '#E5E5E2' : '#373B3E' }}
                  className="text-base sm:text-xl font-light max-w-2xl"
                >
                  {brand.tagline}
                </p>
              )}

              <p
                className={`text-sm sm:text-base max-w-2xl leading-relaxed ${
                  isDark ? 'text-white/80' : 'text-[#373B3E]'
                }`}
              >
                {brand.editorial.summary}
              </p>

              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href="#brand-catalogue"
                  style={{ backgroundColor: brand.palette.accent }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-[4px] text-xs font-semibold uppercase tracking-wider text-white hover:opacity-90 transition-opacity"
                >
                  Explore {brand.name} Products <ArrowRight size={14} />
                </a>
                {brand.websiteUrl && (
                  <a
                    href={brand.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 px-4 py-3 rounded-[4px] text-xs font-semibold uppercase tracking-wider border transition-colors ${
                      isDark
                        ? 'border-white/25 text-white hover:bg-white/10'
                        : 'border-[#E5E5E2] bg-white text-[#17191B] hover:border-[#17191B]'
                    }`}
                  >
                    Visit {brand.name} Website <ExternalLink size={13} />
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-4">
              <div
                className={`p-5 rounded-[4px] border space-y-3 ${
                  isDark
                    ? 'bg-white/5 border-white/15 text-white'
                    : 'bg-white border-[#E5E5E2] text-[#17191B]'
                }`}
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
                  Peak Bikes Stock Overview
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-2xl font-semibold">{brand.products.length}</div>
                    <div className="text-xs opacity-75">
                      {brand.products.length === 1 ? 'Stocked Product' : 'Stocked Products'}
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-semibold">{brand.categories.length}</div>
                    <div className="text-xs opacity-75">
                      {brand.categories.length === 1 ? 'Category' : 'Categories'}
                    </div>
                  </div>
                </div>
                {brand.editorial.keyFamilies.length > 0 && (
                  <div className="pt-2 border-t border-current/15">
                    <p className="text-[11px] font-semibold uppercase tracking-wider opacity-75 mb-1.5">
                      Key Product Families
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {brand.editorial.keyFamilies.map((fam) => (
                        <span
                          key={fam}
                          className={`px-2 py-0.5 rounded text-[11px] ${
                            isDark ? 'bg-white/10 text-white/90' : 'bg-[#F7F7F5] text-[#373B3E]'
                          }`}
                        >
                          {fam}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Category Discovery & Live Catalogue */}
      <section id="brand-catalogue" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p
              style={{ color: brand.palette.accent }}
              className="text-xs font-semibold uppercase tracking-[0.16em] mb-1"
            >
              Genuine Catalogue Stock
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#17191B]">
              {brand.name} Range at Peak Bikes
            </h2>
          </div>

          {brand.categories.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-[3px] text-xs font-semibold uppercase tracking-wider border transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-[#17191B] text-white border-[#17191B]'
                    : 'bg-white text-[#373B3E] border-[#E5E5E2] hover:border-[#17191B]'
                }`}
              >
                All ({brand.products.length})
              </button>
              {brand.categories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-3 py-1.5 rounded-[3px] text-xs font-semibold uppercase tracking-wider border transition-colors ${
                    selectedCategory === cat.slug
                      ? 'bg-[#17191B] text-white border-[#17191B]'
                      : 'bg-white text-[#373B3E] border-[#E5E5E2] hover:border-[#17191B]'
                  }`}
                >
                  {cat.name} ({cat.count})
                </button>
              ))}
            </div>
          )}
        </div>

        {visibleProducts.length === 0 ? (
          <div className="p-8 rounded-[4px] bg-white border border-[#E5E5E2] space-y-3">
            <h3 className="text-lg font-semibold text-[#17191B]">
              No {brand.name} stock currently listed online
            </h3>
            <p className="text-sm text-[#373B3E] max-w-2xl">
              Peak Bikes does not currently hold online retail inventory for {brand.name}. Contact our Chesterfield workshop for servicing or special-order enquiries.
            </p>
            <Link
              to="/services/workshop-booking"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4A6B4E] hover:underline"
            >
              Book Workshop Inspection <ArrowRight size={13} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleProducts.map((product) => (
              <Link
                key={product.id}
                to={`/products/${product.slug}`}
                className="group rounded-[4px] bg-white border border-[#E5E5E2] overflow-hidden hover:border-[#17191B] transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] bg-[#F7F7F5] relative overflow-hidden">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#74787B]">
                        Image pending
                      </div>
                    )}
                    {product.badge && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-[3px] bg-[#17191B] text-white text-[10px] font-semibold uppercase tracking-wider">
                        {product.badge}
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#74787B]">
                      <span>{product.category}</span>
                      <span className={product.inStock ? 'text-emerald-700' : 'text-amber-700'}>
                        {product.inStock
                          ? product.stockCount > 0
                            ? `In Stock (${product.stockCount})`
                            : 'In Stock'
                          : 'Out of Stock'}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#17191B] group-hover:text-[#4A6B4E] transition-colors">
                      {product.name}
                    </h3>
                    {product.description && (
                      <p className="text-xs text-[#373B3E] line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-[#E5E5E2] flex items-center justify-between">
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-[#17191B]">
                      £{product.price.toLocaleString('en-GB')}
                    </span>
                    {product.rrp && product.rrp > product.price && (
                      <span className="text-xs text-[#74787B] line-through">
                        £{product.rrp.toLocaleString('en-GB')}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#17191B] group-hover:translate-x-0.5 transition-transform">
                    View Product <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Category Cross-Links */}
        {brand.categories.length > 0 && (
          <div className="pt-4 flex flex-wrap items-center gap-2 text-xs text-[#373B3E]">
            <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-[#74787B] mr-1">
              <Tag size={12} /> Browse Category:
            </span>
            {brand.categories.map((cat) => (
              <Link
                key={cat.slug}
                to={cat.href}
                className="px-3 py-1 rounded-[3px] bg-white border border-[#E5E5E2] hover:border-[#4A6B4E] hover:text-[#4A6B4E] transition-colors"
              >
                {brand.name} in {cat.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 3. Editorial Buying Guidance, Compatibility & Workshop Backing */}
      <section className="bg-white border-y border-[#E5E5E2] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p
                style={{ color: brand.palette.accent }}
                className="text-xs font-semibold uppercase tracking-[0.16em] mb-1"
              >
                Buying Guidance &amp; Technical Overview
              </p>
              <h2 className="text-2xl font-semibold text-[#17191B]">
                Choosing {brand.name} for UK Riding
              </h2>
            </div>

            {brand.editorial.knownFor && (
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[#17191B]">
                  What {brand.name} Is Known For
                </h3>
                <p className="text-sm text-[#373B3E] leading-relaxed">{brand.editorial.knownFor}</p>
              </div>
            )}

            {brand.editorial.buyingGuidance && (
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[#17191B]">
                  Peak Bikes Buying Advice
                </h3>
                <p className="text-sm text-[#373B3E] leading-relaxed">
                  {brand.editorial.buyingGuidance}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-5">
            {brand.editorial.compatibilityNotes.length > 0 && (
              <div className="p-6 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#17191B]">
                  <Compass size={15} style={{ color: brand.palette.accent }} />
                  Verified Compatibility Notes
                </div>
                <ul className="space-y-2">
                  {brand.editorial.compatibilityNotes.map((note) => (
                    <li key={note} className="flex items-start gap-2 text-xs text-[#373B3E] leading-relaxed">
                      <CheckCircle2 size={14} className="text-emerald-700 shrink-0 mt-0.5" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {brand.editorial.workshopNote && (
              <div className="p-6 rounded-[4px] bg-[#17191B] text-white space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#739376]">
                  <Wrench size={15} />
                  Chesterfield Workshop &amp; Fitting
                </div>
                <p className="text-xs text-[#E5E5E2] leading-relaxed">
                  {brand.editorial.workshopNote}
                </p>
                <Link
                  to="/services/workshop-booking"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#739376] hover:underline"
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
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
          <div>
            <p
              style={{ color: brand.palette.accent }}
              className="text-xs font-semibold uppercase tracking-[0.16em] mb-1"
            >
              Common Questions
            </p>
            <h2 className="text-2xl font-semibold text-[#17191B]">{brand.name} FAQs</h2>
          </div>

          <div className="divide-y divide-[#E5E5E2] rounded-[4px] bg-white border border-[#E5E5E2]">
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
                    <span className="text-sm font-semibold text-[#17191B]">{faq.question}</span>
                    <ChevronDown
                      size={16}
                      className={`shrink-0 text-[#74787B] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm text-[#373B3E] leading-relaxed">{faq.answer}</p>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* 5. Related Manufacturers */}
      {brand.relatedBrands.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14 space-y-5">
          <h2 className="text-xl font-semibold text-[#17191B]">Related Cycling Brands</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {brand.relatedBrands.map((rel) => (
              <Link
                key={rel.slug}
                to={`/brands/${rel.slug}`}
                className="p-4 rounded-[4px] bg-white border border-[#E5E5E2] hover:border-[#4A6B4E] transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <h3 className="text-sm font-semibold text-[#17191B]">{rel.name}</h3>
                  {rel.tagline && <p className="text-xs text-[#373B3E] mt-1">{rel.tagline}</p>}
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#4A6B4E]">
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
