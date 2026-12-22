"use client"

import React from 'react'
import { Link } from "@/lib/next-link"
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'

// Individual card types
function BikeOnColourCard({ card, size = 'large' }) {
  const isLarge = size === 'large'
  return (
    <Link
      to={card.cta?.url || '#'}
      className={`group relative flex flex-col justify-end overflow-hidden rounded-sm pb-card-hover ${isLarge ? 'h-full min-h-[380px]' : 'h-full min-h-[180px]'}`}
      style={{ backgroundColor: card.bgColor || '#111A2E' }}
    >
      {/* Background image */}
      <div className="absolute inset-0 pb-img-zoom">
        <img
          src={card.image}
          alt={card.imageAlt}
          className="w-full h-full object-cover opacity-60 group-hover:opacity-75 transition-opacity duration-500"
          loading="lazy"
        />
      </div>

      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-pb-black/90 via-pb-black/30 to-transparent" />

      {/* Accent glow */}
      {card.accentColor && (
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-20 transition-opacity duration-500"
          style={{ background: `radial-gradient(ellipse at bottom left, ${card.accentColor}, transparent 60%)` }}
        />
      )}

      {/* Ribbon */}
      {card.ribbon && (
        <div className="absolute top-4 left-4">
          <span className="pb-tag">{card.ribbon}</span>
        </div>
      )}

      {/* Content */}
      <div className="relative z-10 p-5">
        {card.logo && (
          <p className="font-display font-700 text-xs uppercase tracking-widest text-pb-muted mb-2">
            {card.logo}
          </p>
        )}
        <h3 className={`font-display font-light uppercase text-av-ivory leading-none mb-1 ${isLarge ? 'text-4xl' : 'text-2xl'}`}>
          {card.heading}
        </h3>
        {card.subheading && (
          <p className={`font-body text-pb-silver mb-4 ${isLarge ? 'text-base' : 'text-sm'}`}>
            {card.subheading}
          </p>
        )}
        {card.cta && (
          <span className="inline-flex items-center gap-2 bg-[#739376] text-[#0A1020] font-medium text-xs uppercase tracking-wider px-4 py-2.5 rounded-[4px] group-hover:bg-[#87A88A] transition-colors">
            {card.cta.text}
            <ArrowRight size={13} className="transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        )}
      </div>
    </Link>
  )
}

function SmallCard({ card }) {
  return (
    <Link
      to={card.url || '#'}
      className="group relative flex flex-col justify-end overflow-hidden rounded-sm pb-card-hover min-h-[180px]"
    >
      {/* Image */}
      <div className="absolute inset-0 pb-img-zoom bg-pb-black-mid">
        <img
          src={card.image}
          alt={card.imageAlt}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-pb-black/90 via-pb-black/40 to-transparent" />

      {/* Content */}
      <div className="relative z-10 p-4">
        {card.label && (
          <p className="text-xs font-semibold uppercase tracking-widest text-[#739376] mb-1">
            {card.label}
          </p>
        )}
        {card.logo && (
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E5E5E2]/70 mb-1">
            {card.logo}
          </p>
        )}
        <h4 className="font-light text-white text-xl leading-tight group-hover:text-[#739376] transition-colors">
          {card.heading}
        </h4>
        {card.subheading && (
          <p className="text-[#E5E5E2]/80 text-xs mt-1">{card.subheading}</p>
        )}
        <div className="mt-3 flex items-center gap-1 text-[#739376] text-xs font-semibold uppercase tracking-wide opacity-0 group-hover:opacity-100 translate-x-0 group-hover:translate-x-1 transition-all duration-200">
          Shop Now <ArrowRight size={12} />
        </div>
      </div>
    </Link>
  )
}

export default function PromoLockup({ row }) {
  const isOneTwo = row.layout === 'OneTwo'

  return (
    <motion.div
      className="grid gap-3"
      style={{ gridTemplateColumns: isOneTwo ? '2fr 1fr' : '1fr 2fr' }}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, ease: [0.25, 1, 0.5, 1] }}
    >
      {isOneTwo ? (
        <>
          {/* Hero card left */}
          <BikeOnColourCard card={row.heroCard} size="large" />
          {/* Two small cards right */}
          <div className="grid grid-rows-2 gap-3">
            {row.smallCards.map((card, i) => (
              <SmallCard key={i} card={card} />
            ))}
          </div>
        </>
      ) : (
        <>
          {/* Two small cards left */}
          <div className="grid grid-rows-2 gap-3">
            {row.smallCards.map((card, i) => (
              <SmallCard key={i} card={card} />
            ))}
          </div>
          {/* Hero card right */}
          <BikeOnColourCard card={row.heroCard} size="large" />
        </>
      )}
    </motion.div>
  )
}
