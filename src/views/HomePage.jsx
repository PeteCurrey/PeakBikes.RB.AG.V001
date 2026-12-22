"use client"

import React from 'react'
import CinematicHero from '../components/hero/CinematicHero.jsx'
import BrandBar from '../components/sections/BrandBar.jsx'
import PromoLockup from '../components/sections/PromoLockup.jsx'
import ProductSlider from '../components/sections/ProductSlider.jsx'
import LifestyleCardLockup from '../components/sections/LifestyleCardLockup.jsx'
import UspRibbon from '../components/sections/UspRibbon.jsx'
import FinanceBanner from '../components/sections/FinanceBanner.jsx'
import NewsletterBanner from '../components/sections/NewsletterBanner.jsx'
import { ScrollReveal } from '../components/motion/ScrollReveal'
import { promoRows, lifestyleRows } from '../data/promos.js'
import { useStorefrontCatalogue } from '../context/StorefrontCatalogueContext.jsx'

export default function HomePage() {
  const { products } = useStorefrontCatalogue()
  const newProducts = products.filter((p) => (p.tags || []).includes('New Season'))
  const newArrivalIds = new Set(newProducts.map((p) => p.id))
  const newArrivalsList = [
    ...newProducts,
    ...products.filter((p) => !newArrivalIds.has(p.id)).slice(0, 6),
  ]

  const saleProducts = products.filter((p) => p.rrp && p.rrp > p.price)
  const featuredDeals = saleProducts.length > 0 ? saleProducts : products.slice(0, 8)

  return (
    <div className="bg-[#F7F7F5] text-[#17191B]">
      {/* 1. Cinematic dark editorial hero */}
      <CinematicHero />

      {/* 2. Brand bar ticker */}
      <BrandBar />

      {/* 3. Promo lockup row 1 */}
      <section className="py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal>
            <PromoLockup row={promoRows[0]} />
          </ScrollReveal>
        </div>
      </section>

      {/* 4. Best Sellers product slider */}
      <ProductSlider
        title="Best Sellers"
        products={products.slice(0, 10)}
        viewAllUrl="/bikes/all"
        theme="light"
      />

      {/* 5. Lifestyle card pair 1 */}
      <section className="py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal>
            <LifestyleCardLockup row={lifestyleRows[0]} />
          </ScrollReveal>
        </div>
      </section>

      {/* 6. Promo lockup row 2 */}
      <section className="pb-14 sm:pb-16">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal>
            <PromoLockup row={promoRows[1]} />
          </ScrollReveal>
        </div>
      </section>

      {/* 7. New Arrivals slider */}
      <ProductSlider
        title="New Arrivals"
        products={newArrivalsList}
        viewAllUrl="/bikes?sort=new"
        theme="light"
      />

      {/* 8. Lifestyle card pair 2 */}
      <section className="py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal>
            <LifestyleCardLockup row={lifestyleRows[1]} />
          </ScrollReveal>
        </div>
      </section>

      {/* 9. Promo lockup row 3 */}
      <section className="pb-14 sm:pb-16">
        <div className="max-w-7xl mx-auto px-6">
          <ScrollReveal>
            <PromoLockup row={promoRows[2]} />
          </ScrollReveal>
        </div>
      </section>

      {/* 10. Current Deals / Featured Selection (deduplicated) */}
      <ProductSlider
        title={saleProducts.length > 0 ? 'Current Deals' : 'Workshop & Trail Favourites'}
        products={featuredDeals}
        viewAllUrl="/bikes/all"
        theme="light"
      />

      {/* 11. USP ribbon */}
      <ScrollReveal>
        <UspRibbon />
      </ScrollReveal>

      {/* 12. Why Shop with Peak Bikes */}
      <ScrollReveal>
        <FinanceBanner />
      </ScrollReveal>

      {/* 13. Newsletter */}
      <ScrollReveal>
        <NewsletterBanner />
      </ScrollReveal>
    </div>
  )
}
