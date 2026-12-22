"use client"

import React, { useRef } from 'react'
import { Link } from "@/lib/next-link"
import { motion, useScroll, useTransform, useSpring } from 'framer-motion'
import { ChevronDown, ArrowRight, Zap, Mountain } from 'lucide-react'

// Staggered word reveal animation
const wordVariants = {
  hidden: { opacity: 0, y: 40, skewY: 3 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    skewY: 0,
    transition: {
      delay: i * 0.12,
      duration: 0.7,
      ease: [0.25, 1, 0.5, 1],
    },
  }),
}

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.1 },
  },
}

export default function CinematicHero() {
  const heroRef = useRef(null)

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })

  // Smooth scroll progress
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 80, damping: 20 })

  // Parallax layers at different depths (Red Bull 3D scroll pattern)
  const bgY           = useTransform(smoothProgress, [0, 1], ['0%', '20%'])     // slowest, deep bg
  const midY          = useTransform(smoothProgress, [0, 1], ['0%', '15%'])     // mid layer
  const textY         = useTransform(smoothProgress, [0, 0.6], ['0%', '-25%'])  // fastest, text scrolls away
  const textOpacity   = useTransform(smoothProgress, [0, 0.45], [1, 0])
  const overlayOpacity= useTransform(smoothProgress, [0, 0.5], [0.25, 0.75])   // darkens on scroll
  const scrollIndicatorOpacity = useTransform(scrollYProgress, [0, 0.1], [1, 0])

  return (
    <section
      ref={heroRef}
      className="relative w-full h-[100svh] min-h-screen overflow-hidden"
      aria-label="Hero section"
    >
      {/* ── LAYER 1: Deep background (Peak Bikes bespoke trail ridge photography) ── */}
      <motion.div
        className="absolute inset-0 will-change-transform"
        style={{ y: bgY, scale: 1.08 }}
      >
        <img
          src="/images/editorial/hero-trail-line.jpg"
          alt="Mountain biker carving a Peak District gritstone ridge trail at golden hour"
          className="w-full h-full object-cover object-[72%_center] sm:object-center"
          fetchPriority="high"
        />
      </motion.div>

      {/* ── LAYER 2: Dark overlay (gets darker on scroll) ── */}
      <motion.div
        className="absolute inset-0 bg-pb-black will-change-opacity"
        style={{ opacity: overlayOpacity }}
      />

      {/* Gradient overlays for depth and typography legibility */}
      <div className="absolute inset-0 bg-gradient-to-t from-pb-black via-transparent to-pb-black/40 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-pb-black/90 via-pb-black/40 to-transparent pointer-events-none" />

      {/* ── LAYER 3: Mid - floating particle accents ── */}
      {/* ── LAYER 3: Mid - subtle warm trail accent ── */}
      <motion.div className="absolute inset-0 pointer-events-none" style={{ y: midY }}>
        <div
          className="absolute right-[20%] top-1/2 -translate-y-1/2 w-[450px] h-[450px] rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(115, 147, 118,0.28), transparent 70%)' }}
        />
      </motion.div>

      {/* ── LAYER 5: Hero text (fastest, scrolls away first) ── */}
      <motion.div
        className="absolute inset-0 flex flex-col justify-center pb-16 sm:pb-0 will-change-transform"
        style={{ y: textY, opacity: textOpacity }}
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 w-full">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="flex items-center gap-2 mb-4"
          >
            <span className="flex items-center gap-1.5 bg-[#739376]/20 border border-[#739376]/45 rounded-[2px] px-2.5 py-1 text-white font-medium text-[11px] uppercase tracking-[0.16em]">
              <Zap size={10} className="fill-[#739376] text-[#739376]" />
              New Season 2027
            </span>
          </motion.div>

          {/* Main headline, staggered word reveal */}
          <motion.div
            className="overflow-hidden mb-3"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <div className="flex flex-wrap gap-x-3 gap-y-0">
              {['FIND', 'YOUR'].map((word, i) => (
                <motion.span
                  key={word}
                  custom={i}
                  variants={wordVariants}
                  className="pb-title hero-text-shadow text-white font-extralight"
                  style={{ fontSize: 'clamp(2.75rem, 6vw, 5rem)', display: 'block', fontWeight: 200 }}
                >
                  {word}
                </motion.span>
              ))}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-0 mt-0.5">
              {['NEXT', 'LINE.'].map((word, i) => (
                <motion.span
                  key={word}
                  custom={i + 2}
                  variants={wordVariants}
                  className="pb-title hero-text-shadow font-extralight"
                  style={{
                    fontSize: 'clamp(2.75rem, 6vw, 5rem)',
                    display: 'block',
                    fontWeight: 200,
                    color: i === 1 ? '#739376' : '#F7F7F5',
                  }}
                >
                  {word}
                </motion.span>
              ))}
            </div>
          </motion.div>

          {/* Sub-headline */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="text-[#E5E5E2] font-normal text-sm sm:text-base max-w-md mb-6 leading-relaxed"
          >
            Discover the bikes, components and equipment that take your riding further.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-wrap items-center gap-3"
          >
            <Link
              to="/bikes"
              className="inline-flex items-center gap-2 rounded-[4px] bg-[#739376] px-5 py-3 text-sm font-medium uppercase tracking-[0.06em] text-[#0A1020] transition-colors duration-200 hover:bg-[#87A88A]"
            >
              Shop Bikes
              <ArrowRight size={14} />
            </Link>
            <a
              href="#categories"
              className="inline-flex items-center gap-2 rounded-[4px] border border-white/35 bg-white/10 px-5 py-3 text-sm font-medium uppercase tracking-[0.06em] text-white transition-colors duration-200 hover:bg-white/20"
            >
              Explore Peak Bikes
            </a>
          </motion.div>

          {/* Stats strip */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2, duration: 0.6 }}
            className="flex items-center gap-6 mt-8"
          >
            {[
              { value: 'Chesterfield', label: 'Workshop & Showroom' },
              { value: 'Mobile Van', label: 'S40–S45, DE4 & DE45' },
              { value: 'Free UK', label: 'Delivery over £50' },
            ].map(({ value, label }) => (
              <div key={label} className="border-l border-white/20 pl-4 first:border-0 first:pl-0">
                <span className="block text-base sm:text-lg font-medium text-white leading-none">{value}</span>
                <span className="block text-[#E5E5E2]/75 text-[11px] font-normal mt-1">{label}</span>
              </div>
            ))}
          </motion.div>
        </div>
      </motion.div>

      {/* ── Scroll indicator ── */}
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none"
        style={{ opacity: scrollIndicatorOpacity }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
      >
        <span className="text-[#E5E5E2]/80 text-[10px] font-semibold uppercase tracking-widest">Scroll</span>
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronDown size={18} className="text-[#739376]" />
        </motion.div>
      </motion.div>

      {/* Bottom gradient bleed into next section */}
      <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-[#17191B] to-transparent pointer-events-none" />
    </section>
  )
}
