"use client"

import React, { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { Link } from "@/lib/next-link"
import { Search, Heart, ShoppingCart, ArrowRight, User } from 'lucide-react'
import { ExploreNavigation } from './ExploreNavigation'
import SiteWideBanner from './SiteWideBanner.jsx'
import { useCart } from '../../context/CartContext.jsx'

function PeakLogo() {
  return (
    <Link to="/" className="flex items-center group flex-shrink-0" aria-label="Peak Bikes Home">
      <img
        src="/peak-bikes-logo.png"
        alt="Peak Bikes"
        className="h-9 w-auto object-contain transition-opacity duration-200 group-hover:opacity-85"
      />
    </Link>
  )
}

export default function Header() {
  const pathname = usePathname()
  const { openCart, openSearch, cartCount, wishlist } = useCart()
  const [scrolled, setScrolled] = useState(false)
  const [exploreOpenPath, setExploreOpenPath] = useState(null)
  const exploreOpen = exploreOpenPath === pathname
  const [isCustomerAuthed, setIsCustomerAuthed] = useState(false)

  useEffect(() => {
    let active = true
    fetch('/api/account/session')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.authenticated) setIsCustomerAuthed(true)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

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
            <div className="flex items-center gap-1 sm:gap-3 min-w-0">
              <button
                onClick={openSearch}
                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-av-mist hover:text-av-ivory transition-colors"
                aria-label="Search"
              >
                <Search size={18} />
              </button>

              <Link
                to="/bikes"
                className="relative w-9 h-9 sm:w-10 sm:h-10 hidden sm:flex items-center justify-center text-av-mist hover:text-av-ivory transition-colors"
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
                className="relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-av-mist hover:text-av-ivory transition-colors"
                aria-label={`Basket (${cartCount} items)`}
              >
                <ShoppingCart size={18} />
                {cartCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-av-accent rounded-full flex items-center justify-center text-av-canvas text-[9px] font-light">
                    {cartCount}
                  </span>
                )}
              </button>

              <Link
                to={isCustomerAuthed ? '/account' : '/login'}
                className="relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-av-mist hover:text-av-ivory transition-colors"
                aria-label={isCustomerAuthed ? 'My Account' : 'Sign In'}
                title={isCustomerAuthed ? 'My Account' : 'Sign In'}
              >
                <User size={18} className={isCustomerAuthed ? 'text-av-accent' : ''} />
                {isCustomerAuthed && (
                  <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-pb-success" />
                )}
              </Link>

              {/* TAFM Signature Animated Explore Button */}
              <button
                type="button"
                onClick={() => setExploreOpenPath((v) => (v === pathname ? null : pathname))}
                aria-expanded={exploreOpen}
                aria-controls="peak-mega-menu"
                aria-label="Open full-screen navigation menu"
                className="explore-btn inline-flex h-10 items-center gap-2 rounded-[2px] border border-white/20 bg-white/5 px-3 sm:px-4 text-xs font-light uppercase tracking-[0.14em] text-av-ivory transition-colors hover:border-av-accent hover:bg-white/10"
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
      <ExploreNavigation open={exploreOpen} onClose={() => setExploreOpenPath(null)} />
    </>
  )
}
