"use client"

import React, { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { Link } from "@/lib/next-link"
import { Search, Heart, ShoppingCart, ArrowRight, User } from 'lucide-react'
import { ExploreNavigation } from './ExploreNavigation'
import SiteWideBanner from './SiteWideBanner.jsx'
import { useCart } from '../../context/CartContext.jsx'

function PeakLogo({ lightSurface = false }) {
  return (
    <Link to="/" className="flex items-center group flex-shrink-0" aria-label="Peak Bikes Home">
      <img
        src="/peak-bikes-logo.png"
        alt="Peak Bikes"
        className={`h-9 w-auto object-contain transition-opacity duration-200 group-hover:opacity-80 ${
          lightSurface ? 'brightness-0' : ''
        }`}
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

  const isHomeHero = pathname === '/' && !scrolled
  const isLightHeader = !isHomeHero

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

  const iconCls = isLightHeader
    ? 'text-[#373B3E] hover:text-[#17191B]'
    : 'text-[#E5E5E2] hover:text-white'

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-40">
        <SiteWideBanner />
        <header
          className={`w-full transition-all duration-300 ease-out ${
            isLightHeader
              ? 'border-b border-[#E5E5E2] bg-white/95 backdrop-blur-md text-[#17191B]'
              : 'border-b border-transparent bg-gradient-to-b from-[#17191B]/75 to-transparent text-white'
          }`}
          style={{ height: 'var(--pb-header-height)' }}
        >
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 h-full flex items-center justify-between gap-4">
            {/* Logo */}
            <PeakLogo lightSurface={isLightHeader} />

            {/* Desktop Primary Retail Links */}
            <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6 text-sm font-medium">
              <Link
                to="/bikes"
                className={`transition-colors ${isLightHeader ? 'text-[#373B3E] hover:text-[#E65B27]' : 'text-white/90 hover:text-white'}`}
              >
                Bikes
              </Link>
              <Link
                to="/components"
                className={`transition-colors ${isLightHeader ? 'text-[#373B3E] hover:text-[#E65B27]' : 'text-white/90 hover:text-white'}`}
              >
                Components
              </Link>
              <Link
                to="/clothing"
                className={`transition-colors ${isLightHeader ? 'text-[#373B3E] hover:text-[#E65B27]' : 'text-white/90 hover:text-white'}`}
              >
                Clothing
              </Link>
              <Link
                to="/builder"
                className={`transition-colors ${isLightHeader ? 'text-[#373B3E] hover:text-[#E65B27]' : 'text-white/90 hover:text-white'}`}
              >
                Build Your Bike
              </Link>
              <Link
                to="/services"
                className={`transition-colors ${isLightHeader ? 'text-[#373B3E] hover:text-[#E65B27]' : 'text-white/90 hover:text-white'}`}
              >
                Workshop
              </Link>
              <Link
                to="/mobile-bike-shop"
                className={`transition-colors ${isLightHeader ? 'text-[#373B3E] hover:text-[#E65B27]' : 'text-white/90 hover:text-white'}`}
              >
                Mobile Servicing
              </Link>
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-1 sm:gap-2.5 min-w-0">
              <button
                onClick={openSearch}
                className={`w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center transition-colors ${iconCls}`}
                aria-label="Search"
              >
                <Search size={18} />
              </button>

              <Link
                to="/bikes"
                className={`relative w-9 h-9 sm:w-10 sm:h-10 hidden sm:flex items-center justify-center transition-colors ${iconCls}`}
                aria-label={`Wishlist (${wishlist.length} items)`}
              >
                <Heart size={18} className={wishlist.length > 0 ? 'text-[#E65B27]' : ''} />
                {wishlist.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-[#E65B27] text-white rounded-full flex items-center justify-center text-[9px] font-semibold">
                    {wishlist.length}
                  </span>
                )}
              </Link>

              <button
                onClick={openCart}
                className={`relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center transition-colors ${iconCls}`}
                aria-label={`Basket (${cartCount} items)`}
              >
                <ShoppingCart size={18} />
                {cartCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-[#E65B27] rounded-full flex items-center justify-center text-white text-[9px] font-semibold">
                    {cartCount}
                  </span>
                )}
              </button>

              <Link
                to={isCustomerAuthed ? '/account' : '/login'}
                className={`relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center transition-colors ${iconCls}`}
                aria-label={isCustomerAuthed ? 'My Account' : 'Sign In'}
                title={isCustomerAuthed ? 'My Account' : 'Sign In'}
              >
                <User size={18} className={isCustomerAuthed ? 'text-[#E65B27]' : ''} />
                {isCustomerAuthed && (
                  <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-emerald-600" />
                )}
              </Link>

              {/* Explore Full-Screen Menu Button */}
              <button
                type="button"
                onClick={() => setExploreOpenPath((v) => (v === pathname ? null : pathname))}
                aria-expanded={exploreOpen}
                aria-controls="peak-mega-menu"
                aria-label="Open full-screen navigation menu"
                className={`inline-flex h-10 items-center gap-2 rounded-[4px] border px-3 sm:px-3.5 text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                  isLightHeader
                    ? 'border-[#E5E5E2] bg-[#F7F7F5] text-[#17191B] hover:border-[#17191B]'
                    : 'border-white/25 bg-white/10 text-white hover:border-white'
                }`}
              >
                <span>Menu</span>
                <span className="flex w-3.5 flex-col gap-[3.5px]" aria-hidden="true">
                  <span className={`block h-px ${isLightHeader ? 'bg-[#E65B27]' : 'bg-[#E65B27]'}`} />
                  <span className={`block h-px ${isLightHeader ? 'bg-[#17191B]' : 'bg-white'}`} />
                  <span className={`block h-px ${isLightHeader ? 'bg-[#17191B]' : 'bg-white'}`} />
                </span>
              </button>

              <Link
                to="/bikes"
                className="hidden sm:inline-flex h-10 items-center gap-2 rounded-[4px] bg-[#E65B27] px-4 text-[13px] font-medium text-white transition-colors duration-200 hover:bg-[#C94A1B]"
              >
                Shop Bikes
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </header>
      </div>

      {/* Full-Screen Mega Menu */}
      <ExploreNavigation open={exploreOpen} onClose={() => setExploreOpenPath(null)} />
    </>
  )
}
