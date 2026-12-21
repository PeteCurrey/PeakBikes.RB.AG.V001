"use client"

import React from 'react'
import { motion } from 'framer-motion'
import CinematicHero from '../components/hero/CinematicHero.jsx'
import ThreeDCanScroll from '../components/ThreeDCanScroll.jsx'
import BrandBar from '../components/sections/BrandBar.jsx'
import PromoLockup from '../components/sections/PromoLockup.jsx'
import ProductSlider from '../components/sections/ProductSlider.jsx'
import LifestyleCardLockup from '../components/sections/LifestyleCardLockup.jsx'
import UspRibbon from '../components/sections/UspRibbon.jsx'
import FinanceBanner from '../components/sections/FinanceBanner.jsx'
import NewsletterBanner from '../components/sections/NewsletterBanner.jsx'
import { ScrollReveal, HairlineRule } from '../components/motion/ScrollReveal'
import { promoRows, lifestyleRows } from '../data/promos.js'
import { useStorefrontCatalogue } from '../context/StorefrontCatalogueContext.jsx'

export default function HomePage() {
  const { products } = useStorefrontCatalogue()
  const newProducts = products.filter((p) => (p.tags || []).includes('New Season'))
  const saleProducts = products.filter((p) => p.rrp && p.rrp > p.price)
  return (
    <>
      {/* 1. Cinematic hero with 3D scroll parallax */}
      <CinematicHero />

      {/* 2. Flagship 3D Can Scroll Experience, UNTOUCHED from Red Bull */}
      <ThreeDCanScroll />

      {/* 3. Brand bar ticker */}
      <BrandBar />

      {/* 3. Promo lockup row 1, OneTwo */}
      <section className="pb-section">
        <div className="max-w-7xl mx-auto px-6">
          <HairlineRule className="mb-10" />
          <ScrollReveal>
            <PromoLockup row={promoRows[0]} />
          </ScrollReveal>
        </div>
      </section>

      {/* 4. Best Sellers product slider (light theme) */}
      <ProductSlider
        title="Best Sellers"
        products={products}
        viewAllUrl="/bikes"
        theme="light"
      />

      {/* 5. Lifestyle card pair 1 */}
      <section className="pb-section pt-0">
        <div className="max-w-7xl mx-auto px-6 pt-10">
          <ScrollReveal>
            <LifestyleCardLockup row={lifestyleRows[0]} />
          </ScrollReveal>
        </div>
      </section>

      {/* 6. Promo lockup row 2, TwoOne */}
      <section className="pb-section">
        <div className="max-w-7xl mx-auto px-6">
          <HairlineRule className="mb-10" />
          <ScrollReveal>
            <PromoLockup row={promoRows[1]} />
          </ScrollReveal>
        </div>
      </section>

      {/* 7. New Arrivals slider */}
      <ProductSlider
        title="New Arrivals"
        products={[...newProducts, ...products.slice(0, 4)]}
        viewAllUrl="/bikes?sort=new"
      />

      {/* 8. Lifestyle card pair 2 */}
      <section className="pb-section pt-0">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal>
            <LifestyleCardLockup row={lifestyleRows[1]} />
          </ScrollReveal>
        </div>
      </section>

      {/* 9. Promo lockup row 3, OneTwo */}
      <section className="pb-section">
        <div className="max-w-7xl mx-auto px-6">
          <HairlineRule className="mb-10" />
          <ScrollReveal>
            <PromoLockup row={promoRows[2]} />
          </ScrollReveal>
        </div>
      </section>

      {/* 10. Sale slider (light theme) */}
      <ProductSlider
        title="Current Deals"
        products={[...saleProducts, ...products]}
        viewAllUrl="/sale"
        theme="light"
      />

      {/* 11. USP ribbon */}
      <ScrollReveal>
        <UspRibbon />
      </ScrollReveal>

      {/* 12. Finance / Why Peak Bikes */}
      <ScrollReveal>
        <FinanceBanner />
      </ScrollReveal>

      {/* 13. Newsletter */}
      <ScrollReveal>
        <NewsletterBanner />
      </ScrollReveal>
    </>
  )
}
