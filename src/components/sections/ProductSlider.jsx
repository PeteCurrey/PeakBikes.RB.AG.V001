"use client"

import React, { useRef, useState, useCallback } from 'react'
import { Link } from "@/lib/next-link"
import { motion } from 'framer-motion'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import ProductCard from '../ui/ProductCard.jsx'

export default function ProductSlider({
  title,
  products = [],
  viewAllUrl = '/bikes',
  theme = 'light',
  emptyMessage = 'New stock is being prepared for this collection. Browse our full catalogue or speak with our Chesterfield workshop team.',
}) {
  const safeProducts = Array.isArray(products) ? products : []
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
    <section className={`pb-section ${isLight ? 'bg-[#F7F7F5] text-[#17191B] border-y border-[#E5E5E2]' : 'bg-[#17191B] text-[#F7F7F5]'}`}>
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <motion.div
          className="flex items-end justify-between mb-7"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
        >
          <div>
            <div className="w-10 h-0.5 bg-[#739376] mb-3" />
            <h2 className={`text-2xl sm:text-3xl font-light tracking-tight ${isLight ? 'text-[#17191B]' : 'text-white'}`}>{title}</h2>
          </div>
          <div className="flex items-center gap-2">
            {safeProducts.length > 0 && (
              <>
                {/* Scroll arrows */}
                <button
                  onClick={() => scrollBy(-1)}
                  className={`w-9 h-9 rounded-[4px] border flex items-center justify-center transition-colors ${
                    isLight
                      ? 'bg-white border-[#E5E5E2] text-[#373B3E] hover:text-[#17191B] hover:border-[#17191B]'
                      : 'bg-pb-black-card border-pb-border text-pb-silver hover:text-av-ivory hover:border-pb-orange/40'
                  }`}
                  aria-label="Scroll left"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() => scrollBy(1)}
                  className={`w-9 h-9 rounded-[4px] border flex items-center justify-center transition-colors ${
                    isLight
                      ? 'bg-white border-[#E5E5E2] text-[#373B3E] hover:text-[#17191B] hover:border-[#17191B]'
                      : 'bg-pb-black-card border-pb-border text-pb-silver hover:text-av-ivory hover:border-pb-orange/40'
                  }`}
                  aria-label="Scroll right"
                >
                  <ChevronRight size={16} />
                </button>
              </>
            )}
            <Link
              to={viewAllUrl}
              className={`group hidden sm:flex items-center gap-1.5 ml-2 font-medium text-sm uppercase tracking-wide transition-colors ${isLight ? 'text-[#4A6B4E] hover:text-[#3B573F]' : 'text-[#739376] hover:text-[#87A88A]'}`}
            >
              View All <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </motion.div>

        {/* Draggable rail or clean empty-catalogue state */}
        {safeProducts.length > 0 ? (
          <div
            ref={railRef}
            className="flex gap-4 overflow-x-auto hide-scrollbar draggable-rail pb-2"
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={stopDrag}
            onMouseLeave={stopDrag}
            style={{ cursor: 'grab' }}
          >
            {safeProducts.map((product) => (
              <div
                key={product.id}
                className="flex-shrink-0 w-[260px] sm:w-[280px]"
                style={{ pointerEvents: isDragging ? 'none' : 'auto' }}
              >
                <ProductCard product={product} theme={theme} />
              </div>
            ))}
          </div>
        ) : (
          <div
            className={`rounded-[4px] border p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              isLight
                ? 'bg-white border-[#E5E5E2] text-[#373B3E]'
                : 'bg-pb-black-card border-pb-border text-pb-silver'
            }`}
          >
            <p className="text-sm leading-relaxed max-w-2xl">{emptyMessage}</p>
            <Link
              to={viewAllUrl}
              className={`inline-flex items-center gap-2 rounded-[4px] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider shrink-0 transition-colors ${
                isLight
                  ? 'bg-[#17191B] text-white hover:bg-[#4A6B4E]'
                  : 'bg-av-accent text-av-canvas hover:opacity-90'
              }`}
            >
              Browse Catalogue <ArrowRight size={13} />
            </Link>
          </div>
        )}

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
