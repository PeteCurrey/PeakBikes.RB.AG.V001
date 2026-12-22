"use client"

import React from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from '@/lib/next-link'
import CinematicHero from '../components/hero/CinematicHero.jsx'
import CinematicBikeScroll from '../components/CinematicBikeScroll'
import { Project01CinematicExperience } from '../components/brands/Project01CinematicExperience'
import { getPublishedBrand } from '../lib/brands/ecosystem'
import BrandBar from '../components/sections/BrandBar.jsx'
import ProductSlider from '../components/sections/ProductSlider.jsx'
import { EmptyCatalogueState } from '../components/ui/EmptyCatalogueState'
import EditorialBannerSection from '../components/sections/EditorialBannerSection'
import UspRibbon from '../components/sections/UspRibbon.jsx'
import FinanceBanner from '../components/sections/FinanceBanner.jsx'
import NewsletterBanner from '../components/sections/NewsletterBanner.jsx'
import { ScrollReveal } from '../components/motion/ScrollReveal'
import { useStorefrontCatalogue } from '../context/StorefrontCatalogueContext.jsx'

const SHOPPING_CATEGORIES = [
  {
    title: 'Mountain Bikes',
    subtitle: 'Enduro, trail & downhill builds',
    href: '/bikes/mountain',
    image: '/images/login/rider-trail.jpg',
  },
  {
    title: 'Electric MTBs',
    subtitle: 'High-torque trail e-bikes',
    href: '/bikes/electric',
    image: '/peak-bikes-hero.png',
  },
  {
    title: 'Components',
    subtitle: 'Forks, brakes, drivetrains & wheels',
    href: '/components',
    image: '/images/editorial/components-detail.jpg',
  },
  {
    title: 'Clothing & Helmets',
    subtitle: 'Trail apparel & impact protection',
    href: '/clothing',
    image: '/images/editorial/riding-experience.jpg',
  },
  {
    title: 'Build Your Bike',
    subtitle: 'Custom spec & compatibility check',
    href: '/builder',
    image: '/images/mobile-workshop/webp/08-lifestyle-cycling-environment.webp',
  },
]

export default function HomePage() {
  const { products } = useStorefrontCatalogue()
  const alkotaBrand = getPublishedBrand('alkota')

  const featuredBikes = products
    .filter((p) => ['Full Suspension', 'Hardtail', 'Electric MTB'].includes(p.category))
    .slice(0, 8)

  const newProducts = products.filter((p) => (p.tags || []).includes('New Season'))
  const newArrivalIds = new Set(newProducts.map((p) => p.id))
  const newArrivalsList = [
    ...newProducts,
    ...products.filter((p) => !newArrivalIds.has(p.id)).slice(0, 8),
  ]

  const saleProducts = products.filter((p) => p.rrp && p.rrp > p.price)
  const currentDealsList = saleProducts.length > 0 ? saleProducts : featuredBikes

  const componentsAndEssentials = products
    .filter((p) => ['Components', 'Clothing', 'Helmets', 'Accessories'].includes(p.category))
    .slice(0, 10)

  return (
    <div className="bg-[#F7F7F5] text-[#17191B]">
      {/* 1. Section A — Opening Campaign Hero: FIND YOUR NEXT LINE. */}
      <CinematicHero />

      {/* 2. Key Shopping Categories */}
      <section id="categories" className="py-14 sm:py-16 bg-white border-b border-[#E5E5E2]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4A6B4E] mb-1.5">
                Shop by Discipline
              </p>
              <h2 className="text-2xl sm:text-4xl font-light tracking-tight text-[#17191B]">
                Built for Every Trail
              </h2>
            </div>
            <Link
              to="/bikes/all"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#17191B] hover:text-[#4A6B4E] transition-colors"
            >
              View Full Catalogue <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {SHOPPING_CATEGORIES.map((cat) => (
              <Link
                key={cat.title}
                to={cat.href}
                className="group relative aspect-[4/5] overflow-hidden bg-[#17191B] flex flex-col justify-end p-4"
              >
                <img
                  src={cat.image}
                  alt={cat.title}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 group-hover:opacity-90 transition-all duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#17191B]/90 via-[#17191B]/25 to-transparent" />
                <div className="relative z-10">
                  <h3 className="text-base font-light text-white group-hover:text-[#739376] transition-colors">
                    {cat.title}
                  </h3>
                  <p className="text-xs text-[#E5E5E2]/80 mt-0.5">{cat.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Section B — ALKOTA Project 01 Cinematic Scroll Experience */}
      {alkotaBrand ? (
        <Project01CinematicExperience brand={alkotaBrand} />
      ) : (
        <CinematicBikeScroll />
      )}

      {/* 4. Best Sellers */}
      <ProductSlider
        title="Best Sellers"
        products={products.slice(0, 10)}
        viewAllUrl="/bikes/all"
        theme="light"
        emptyMessage="Our rider-favourite bikes and components are currently being updated. Explore our workshop services or configure a custom build."
      />

      {/* 5. Section C — Full-Width Riding Experience: MORE THAN THE BIKE. */}
      <EditorialBannerSection
        eyebrow="Rider Apparel & Protection"
        headline="More Than The Bike."
        copy="The right equipment changes how you ride. Find the kit that works as hard as you do."
        image="/images/editorial/riding-experience.jpg"
        imageAlt="Mountain biker riding rooty forest singletrack in technical trail gear"
        objectPosition="object-center"
        align="left"
        ctas={[
          { label: 'Shop Clothing & Protection', href: '/clothing', variant: 'primary' },
          { label: 'Explore Helmets', href: '/helmets', variant: 'outline' },
        ]}
      />

      {/* 6. New Arrivals */}
      <ProductSlider
        title="New Arrivals"
        products={newArrivalsList}
        viewAllUrl="/bikes?sort=new"
        theme="light"
        emptyMessage="New season bikes and components are arriving soon. Check back shortly or browse our full range."
      />

      {/* 7. Featured Brands + ALKOTA Brand World Spotlight */}
      <BrandBar />
      {alkotaBrand && (
        <section className="bg-white border-b border-[#E5E5E2] py-10">
          <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E65B27]">
                Featured Brand World · Pre-Production Development
              </p>
              <h2 className="text-2xl sm:text-3xl font-light tracking-tight text-[#17191B]">
                ALKOTA — Project 01
              </h2>
              <p className="text-sm text-[#373B3E] leading-relaxed">
                Explore ALKOTA&apos;s R00 full-carbon all-mountain chassis programme, engineering architecture, development journal, and linked Peak Bikes components.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/brands/alkota/project-01"
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#E65B27] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#C94A1B] transition-colors"
              >
                Explore Project 01 <ArrowRight size={14} />
              </Link>
              <Link
                to="/brands/alkota"
                className="inline-flex items-center gap-2 rounded-[4px] border border-[#17191B] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#17191B] hover:border-[#E65B27] hover:text-[#E65B27] transition-colors"
              >
                ALKOTA Brand Hub
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 8. Section D — Performance & Technology: EVERY DETAIL MATTERS. */}
      <EditorialBannerSection
        eyebrow="Components & Upgrades"
        headline="Every Detail Matters."
        copy="Performance starts with the components you trust — suspension, brakes, wheels and drivetrains selected by riders."
        image="/images/editorial/components-detail.jpg"
        imageAlt="Close-up of mountain bike suspension fork, hydraulic disc brake rotor, and CNC crankset"
        objectPosition="object-center"
        align="right"
        ctas={[
          { label: 'Explore Components', href: '/components', variant: 'primary' },
        ]}
      />

      {/* 9. Selected Components & Riding Essentials */}
      <ProductSlider
        title="Components & Riding Essentials"
        products={componentsAndEssentials}
        viewAllUrl="/components"
        theme="light"
        emptyMessage="Suspension, brakes, drivetrains, tyres, and trail apparel will appear here as stock is published."
      />

      {/* 10. Current Deals / Featured Bikes */}
      <ProductSlider
        title={saleProducts.length > 0 ? 'Current Deals' : 'Featured Bikes'}
        products={currentDealsList}
        viewAllUrl={saleProducts.length > 0 ? '/sale' : '/bikes/all'}
        theme="light"
        emptyMessage="Featured mountain bike builds and seasonal offers will appear here when published."
      />

      {/* 9. Section E — Workshop & Expertise: EXPERTISE BEHIND EVERY RIDE. */}
      <EditorialBannerSection
        eyebrow="Chesterfield Workshop & Mobile Van"
        headline="Expertise Behind Every Ride."
        copy="From routine servicing to getting your dream build dialled in, our workshop team is here to help."
        image="/images/mobile-workshop/webp/05-technician-servicing-mtb.webp"
        imageAlt="Peak Bikes technician servicing a full-suspension mountain bike"
        objectPosition="object-center"
        align="left"
        ctas={[
          { label: 'Explore Workshop Services', href: '/services', variant: 'primary' },
          { label: 'Peak Bikes Mobile', href: '/mobile-bike-shop', variant: 'outline' },
        ]}
      />

      {/* 10. Workshop / Service & Trust Sections */}
      <ScrollReveal>
        <FinanceBanner />
      </ScrollReveal>

      <ScrollReveal>
        <UspRibbon />
      </ScrollReveal>

      {/* 11. Newsletter */}
      <ScrollReveal>
        <NewsletterBanner />
      </ScrollReveal>
    </div>
  )
}
