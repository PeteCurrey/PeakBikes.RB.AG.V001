"use client"

import React, { useState } from 'react'
import { Link } from "@/lib/next-link"
import { motion } from 'framer-motion'
import { useStorefrontCatalogue } from '../../context/StorefrontCatalogueContext.jsx'

export default function BrandBar() {
  const { brands } = useStorefrontCatalogue()
  const allBrands = [...brands, ...brands]
  const [isPaused, setIsPaused] = useState(false)

  return (
    <section className="relative bg-white border-y border-[#E5E5E2] overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 py-5 flex items-center gap-6">
        {/* Label */}
        <div className="flex-shrink-0 hidden md:block">
          <Link
            to="/brands"
            className="text-xs font-semibold uppercase tracking-[0.14em] text-[#74787B] hover:text-[#4A6B4E] transition-colors whitespace-nowrap"
          >
            Top Brands →
          </Link>
        </div>

        {/* Divider */}
        <div className="hidden md:block w-px h-6 bg-[#E5E5E2] flex-shrink-0" />

        {/* Scrolling brand strip */}
        <div
          className="flex-1 overflow-hidden"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <motion.div
            className="flex items-center gap-10"
            animate={{ x: ['0%', '-50%'] }}
            transition={{
              duration: 28,
              ease: 'linear',
              repeat: Infinity,
              repeatType: 'loop',
            }}
            style={{ animationPlayState: isPaused ? 'paused' : 'running' }}
          >
            {allBrands.map((brand, idx) => (
              <Link
                key={`${brand.id}-${idx}`}
                to={brand.url}
                className="flex-shrink-0 group flex items-center justify-center"
                aria-label={brand.name}
                tabIndex={idx >= brands.length ? -1 : 0}
                aria-hidden={idx >= brands.length}
              >
                {brand.logo ? (
                  <img
                    src={brand.logo}
                    alt={`${brand.name} logo`}
                    loading="lazy"
                    className="h-7 w-auto max-w-[130px] object-contain opacity-80 group-hover:opacity-100 transition-opacity duration-200"
                  />
                ) : (
                  <span
                    className="font-semibold text-lg uppercase tracking-tight text-[#373B3E]/70 group-hover:text-[#4A6B4E] transition-colors duration-200 whitespace-nowrap"
                    style={{ letterSpacing: '-0.02em' }}
                  >
                    {brand.name}
                  </span>
                )}
              </Link>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  )
}
