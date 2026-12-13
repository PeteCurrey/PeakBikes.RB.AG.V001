"use client"

import React, { useState, useEffect, useRef } from 'react'
import { Link } from "@/lib/next-link"
import { motion, useScroll, useMotionValueEvent } from 'framer-motion'
import { Search, Heart, ShoppingCart, Menu, User, MapPin } from 'lucide-react'
import { navigation } from '../../data/navigation.js'
import MegaMenu from './MegaMenu.jsx'
import MobileDrawer from './MobileDrawer.jsx'
import SiteWideBanner from './SiteWideBanner.jsx'
import { useCart } from '../../context/CartContext.jsx'

// Peak Bikes Logo SVG
function PeakLogo() {
  return (
    <Link to="/" className="flex items-center gap-2 group flex-shrink-0">
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="36" height="36" rx="3" fill="#0A1020"/>
        <path d="M18 5 L31 30 H5 Z" fill="#5B8CFF" opacity="0.95"/>
        <path d="M18 13 L27 28 H9 Z" fill="#0A1020"/>
        <path d="M18 13 L22 20 L14 20 Z" fill="#5B8CFF" opacity="0.5"/>
      </svg>
      <div className="leading-none">
        <span className="block font-display font-900 text-xl text-av-ivory uppercase tracking-tight group-hover:text-pb-orange transition-colors">
          Peak
        </span>
        <span className="block font-display font-500 text-[9px] text-pb-muted uppercase tracking-[0.18em]">
          Bikes
        </span>
      </div>
    </Link>
  )
}

export default function Header() {
  const { openCart, openSearch, cartCount, wishlist } = useCart()
  const [scrolled, setScrolled] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.scrollY > 20
    }
    return false
  })
  const [activeMenu, setActiveMenu] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const menuTimeout = useRef(null)

  const { scrollY } = useScroll()

  useMotionValueEvent(scrollY, 'change', (val) => {
    setScrolled(val > 20)
  })

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Close mega menu on escape
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setActiveMenu(null) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const handleMouseEnter = (id) => {
    clearTimeout(menuTimeout.current)
    setActiveMenu(id)
  }

  const handleMouseLeave = () => {
    menuTimeout.current = setTimeout(() => setActiveMenu(null), 120)
  }

  const activeItem = navigation.main.find(n => n.id === activeMenu)

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-50">
        <SiteWideBanner />
        <motion.header
          className={`w-full transition-all duration-300 ${
            scrolled || activeMenu ? 'glass-nav shadow-xl' : 'nav-transparent'
          }`}
          style={{ height: 'var(--pb-header-height)' }}
        >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center gap-6">

          {/* Mobile hamburger */}
          <button
            className="lg:hidden flex-shrink-0 w-10 h-10 flex items-center justify-center text-av-ivory hover:text-pb-orange transition-colors"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>

          {/* Logo */}
          <PeakLogo />

          {/* Main nav, desktop */}
          <nav className="hidden lg:flex items-center gap-0 flex-1 ml-4">
            {navigation.main.map((item) => (
              <div
                key={item.id}
                onMouseEnter={() => handleMouseEnter(item.id)}
                onMouseLeave={handleMouseLeave}
                className="relative"
              >
                <Link
                  to={item.url}
                  className={`relative flex items-center h-[var(--pb-header-height)] px-4 font-display font-700 text-[0.88rem] uppercase tracking-wide transition-colors duration-150 ${
                    item.highlight
                      ? 'text-pb-orange hover:text-pb-orange-bright'
                      : activeMenu === item.id
                        ? 'text-av-ivory'
                        : 'text-pb-silver hover:text-av-ivory'
                  }`}
                >
                  {item.label}
                  {/* Active underline */}
                  <span
                    className={`absolute bottom-0 left-4 right-4 h-0.5 bg-pb-orange transition-transform duration-200 origin-left ${
                      activeMenu === item.id ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </Link>
              </div>
            ))}
          </nav>

          {/* Utility nav, right */}
          <div className="hidden lg:flex items-center gap-1 ml-auto flex-shrink-0">
            {navigation.utility.slice(0, 2).map((item) => (
              <Link
                key={item.label}
                to={item.url}
                className="px-3 py-2 text-pb-muted hover:text-av-ivory font-body text-xs font-500 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* Icon actions */}
          <div className="flex items-center gap-1 ml-auto lg:ml-0 flex-shrink-0">
            <button
              onClick={openSearch}
              className="w-10 h-10 flex items-center justify-center text-pb-silver hover:text-av-ivory transition-colors group"
              aria-label="Search"
            >
              <Search size={19} className="group-hover:scale-105 transition-transform" />
            </button>
            <Link
              to="/bikes"
              className="w-10 h-10 hidden sm:flex items-center justify-center text-pb-silver hover:text-av-ivory transition-colors"
              aria-label="Account"
            >
              <User size={19} />
            </Link>
            <Link
              to="/bikes"
              className="relative w-10 h-10 hidden sm:flex items-center justify-center text-pb-silver hover:text-av-ivory transition-colors"
              aria-label={`Wishlist (${wishlist.length} items)`}
            >
              <Heart size={19} className={wishlist.length > 0 ? 'text-pb-orange' : ''} />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-pb-black-mid border border-pb-orange text-pb-orange rounded-full flex items-center justify-center text-[9px] font-display font-900">
                  {wishlist.length}
                </span>
              )}
            </Link>
            <button
              onClick={openCart}
              className="relative w-10 h-10 flex items-center justify-center text-pb-silver hover:text-av-ivory transition-colors"
              aria-label={`Basket (${cartCount} items)`}
            >
              <ShoppingCart size={19} />
              {cartCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-pb-orange rounded-full flex items-center justify-center text-av-ivory text-[9px] font-display font-900">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mega menu, positioned relative to header */}
        <div
          onMouseEnter={() => { clearTimeout(menuTimeout.current) }}
          onMouseLeave={handleMouseLeave}
          className="relative"
        >
          <MegaMenu
            item={activeItem}
            isOpen={!!activeMenu}
            onClose={() => setActiveMenu(null)}
          />
        </div>
      </motion.header>
    </div>

    {/* Mobile drawer */}
    <MobileDrawer isOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
  </>
)
}
