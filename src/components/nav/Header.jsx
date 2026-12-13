"use client"

import React, { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { Link } from "@/lib/next-link"
import { Search, Heart, ShoppingCart, ArrowRight } from 'lucide-react'
import { ExploreNavigation } from './ExploreNavigation'
import SiteWideBanner from './SiteWideBanner.jsx'
import { useCart } from '../../context/CartContext.jsx'

function PeakLogo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0">
      <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="36" height="36" rx="2" fill="#111A2E" />
        <path d="M18 5 L31 30 H5 Z" fill="#5B8CFF" opacity="0.95" />
        <path d="M18 13 L27 28 H9 Z" fill="#0A1020" />
        <path d="M18 13 L22 20 L14 20 Z" fill="#5B8CFF" opacity="0.5" />
      </svg>
      <div className="leading-none">
        <span className="block text-lg font-light text-av-ivory uppercase tracking-[0.12em] group-hover:text-av-accent transition-colors">
          Peak
        </span>
        <span className="block text-[9px] font-light text-av-graphite uppercase tracking-[0.22em]">
          Bikes
        </span>
      </div>
    </Link>
  )
}

export default function Header() {
  const pathname = usePathname()
  const { openCart, openSearch, cartCount, wishlist } = useCart()
  const [scrolled, setScrolled] = useState(false)
  const [exploreOpen, setExploreOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setExploreOpen(false)
  }, [pathname])

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-40">
        <SiteWideBanner />
        <header
          className={`w-full transition-all duration-500 ease-out ${
            scrolled
              ? 'border-b border-white/10 bg-[#0A1020]/80 backdrop-blur-md'
              : 'border-b border-transparent bg-transparent'
          }`}
          style={{ height: 'var(--pb-header-height)' }}
        >
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 h-full flex items-center justify-between gap-4">
            {/* Logo */}
            <PeakLogo />

            {/* Right Actions: Icons + TAFM Explore Button + Primary CTA */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={openSearch}
                className="w-10 h-10 flex items-center justify-center text-av-mist hover:text-av-ivory transition-colors"
                aria-label="Search"
              >
                <Search size={18} />
              </button>

              <Link
                to="/bikes"
                className="relative w-10 h-10 hidden sm:flex items-center justify-center text-av-mist hover:text-av-ivory transition-colors"
                aria-label={`Wishlist (${wishlist.length} items)`}
              >
                <Heart size={18} className={wishlist.length > 0 ? 'text-av-accent' : ''} />
                {wishlist.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-av-raised border border-av-accent text-av-accent rounded-full flex items-center justify-center text-[9px] font-light">
                    {wishlist.length}
                  </span>
                )}
              </Link>

              <button
                onClick={openCart}
                className="relative w-10 h-10 flex items-center justify-center text-av-mist hover:text-av-ivory transition-colors"
                aria-label={`Basket (${cartCount} items)`}
              >
                <ShoppingCart size={18} />
                {cartCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-av-accent rounded-full flex items-center justify-center text-av-canvas text-[9px] font-light">
                    {cartCount}
                  </span>
                )}
              </button>

              {/* TAFM Signature Animated Explore Button */}
              <button
                type="button"
                onClick={() => setExploreOpen((v) => !v)}
                aria-expanded={exploreOpen}
                aria-controls="peak-mega-menu"
                aria-label="Open full-screen navigation menu"
                className="explore-btn inline-flex h-10 items-center gap-2.5 rounded-[2px] border border-white/20 bg-white/5 px-4 text-xs font-light uppercase tracking-[0.14em] text-av-ivory transition-colors hover:border-av-accent hover:bg-white/10"
              >
                <span>Explore</span>
                <span className="flex w-3.5 flex-col gap-[3.5px]" aria-hidden="true">
                  <span className="burger-bar-1 block h-px origin-left bg-av-accent" />
                  <span className="burger-bar-2 block h-px origin-left bg-av-ivory" />
                  <span className="burger-bar-3 block h-px origin-left bg-av-ivory" />
                </span>
              </button>

              <Link
                to="/bikes"
                className="hidden sm:inline-flex h-10 items-center gap-2 rounded-[2px] border border-av-accent/70 bg-av-accent/10 px-4 text-[13px] font-light tracking-[0.04em] text-av-ivory transition-all duration-200 hover:bg-av-accent hover:text-av-canvas"
              >
                Shop Bikes
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </header>
      </div>

      {/* Full-Screen Mega Menu (TAFM pattern) */}
      <ExploreNavigation open={exploreOpen} onClose={() => setExploreOpen(false)} />
    </>
  )
}
