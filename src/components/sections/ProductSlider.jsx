"use client"

import React, { useRef, useState, useCallback } from 'react'
import { Link } from "@/lib/next-link"
import { motion } from 'framer-motion'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import ProductCard from '../ui/ProductCard.jsx'

export default function ProductSlider({ title, products, viewAllUrl = '/bikes', theme = 'dark' }) {
  const isLight = theme === 'light'
  const railRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)
  const dragStart = useRef({ x: 0, scrollLeft: 0 })

  // Mouse drag scroll (Red Bull draggable rail pattern)
  const onMouseDown = useCallback((e) => {
    setIsDragging(true)
    dragStart.current = { x: e.clientX, scrollLeft: railRef.current.scrollLeft }
    railRef.current.style.cursor = 'grabbing'
  }, [])

  const onMouseMove = useCallback((e) => {
    if (!isDragging) return
    const dx = e.clientX - dragStart.current.x
    railRef.current.scrollLeft = dragStart.current.scrollLeft - dx
  }, [isDragging])

  const stopDrag = useCallback(() => {
    setIsDragging(false)
    if (railRef.current) railRef.current.style.cursor = 'grab'
  }, [])

  const scrollBy = (dir) => {
    const w = railRef.current?.offsetWidth || 300
    railRef.current?.scrollBy({ left: dir * (w * 0.75), behavior: 'smooth' })
  }

  return (
    <section className={`pb-section ${isLight ? 'bg-[#F4F6FA] text-[#0A1020] border-y border-[#0A1020]/10' : ''}`}>
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <motion.div
          className="flex items-end justify-between mb-7"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
        >
          <div className="pb-accent-line">
            <h2 className={`pb-section-title ${isLight ? 'text-[#0A1020]' : 'text-av-ivory'}`}>{title}</h2>
          </div>
          <div className="flex items-center gap-2">
            {/* Scroll arrows */}
            <button
              onClick={() => scrollBy(-1)}
              className={`w-9 h-9 rounded-sm border flex items-center justify-center transition-colors ${
                isLight
                  ? 'bg-white border-[#0A1020]/15 text-[#0A1020]/70 hover:text-[#0A1020] hover:border-av-accent'
                  : 'bg-pb-black-card border-pb-border text-pb-silver hover:text-av-ivory hover:border-pb-orange/40'
              }`}
              aria-label="Scroll left"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => scrollBy(1)}
              className={`w-9 h-9 rounded-sm border flex items-center justify-center transition-colors ${
                isLight
                  ? 'bg-white border-[#0A1020]/15 text-[#0A1020]/70 hover:text-[#0A1020] hover:border-av-accent'
                  : 'bg-pb-black-card border-pb-border text-pb-silver hover:text-av-ivory hover:border-pb-orange/40'
              }`}
              aria-label="Scroll right"
            >
              <ChevronRight size={16} />
            </button>
            <Link
              to={viewAllUrl}
              className="group hidden sm:flex items-center gap-1.5 ml-2 text-pb-orange font-light text-sm uppercase tracking-wide av-link-underline transition-colors"
            >
              View All <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </motion.div>

        {/* Draggable rail */}
        <div
          ref={railRef}
          className="flex gap-4 overflow-x-auto hide-scrollbar draggable-rail pb-2"
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={stopDrag}
          onMouseLeave={stopDrag}
          style={{ cursor: 'grab' }}
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="flex-shrink-0 w-[260px] sm:w-[280px]"
              style={{ pointerEvents: isDragging ? 'none' : 'auto' }}
            >
              <ProductCard product={product} theme={theme} />
            </div>
          ))}
        </div>

        {/* Mobile "View All" */}
        <div className="mt-5 sm:hidden text-center">
          <Link
            to={viewAllUrl}
            className={
              isLight
                ? 'inline-flex items-center gap-2 rounded-[2px] border border-[#0A1020]/25 px-5 py-2.5 text-sm font-light uppercase tracking-wide text-[#0A1020] hover:border-av-accent transition-colors'
                : 'pb-btn-outline text-sm'
            }
          >
            View All {title} <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  )
}
