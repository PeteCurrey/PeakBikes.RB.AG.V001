"use client"

import React, { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Heart, Menu, Search, ShoppingCart, User } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { useCart } from '../../context/CartContext.jsx'
import { ExploreNavigation } from './ExploreNavigation'

export const BOOKING_PATH = '/services/workshop-booking'

const iconBase = 'relative flex h-11 w-11 items-center justify-center rounded transition-colors'

function Count({ value }) {
  if (!value) return null
  return (
    <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-semibold text-white">
      {value}
    </span>
  )
}

function SearchField({ overHero }) {
  const { openSearch } = useCart()
  const [query, setQuery] = useState('')
  return (
    <form
      role="search"
      className="relative hidden max-w-xl flex-1 lg:block"
      onSubmit={(e) => {
        e.preventDefault()
        openSearch(query)
        setQuery('')
      }}
    >
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search the shop"
        placeholder="Search bikes, parts and brands"
        className={`h-11 w-full rounded border pl-4 pr-12 text-base ${
          overHero
            ? 'border-white/40 bg-night/40 text-white placeholder:text-on-dark-soft focus:border-white'
            : 'border-line-strong bg-surface text-ink placeholder:text-muted focus:border-brand'
        }`}
      />
      <button
        type="submit"
        aria-label="Search"
        className={`absolute right-0 top-0 flex h-11 w-11 items-center justify-center ${overHero ? 'text-white' : 'text-body hover:text-ink'}`}
      >
        <Search size={18} />
      </button>
    </form>
  )
}

export default function Header() {
  const pathname = usePathname()
  const { openCart, openSearch, cartCount, wishlist } = useCart()
  const [scrolled, setScrolled] = useState(false)
  const [menuPath, setMenuPath] = useState(null)
  const [signedIn, setSignedIn] = useState(false)
  const menuOpen = menuPath === pathname

  useEffect(() => {
    let active = true
    fetch('/api/account/session')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active) setSignedIn(Boolean(d?.authenticated))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])

  // At the top of the home page the header sits on the picture
  const overHero = pathname === '/' && !scrolled
  const iconButton = `${iconBase} ${overHero ? 'text-white hover:bg-white/15' : 'text-body hover:bg-page hover:text-ink'}`
  const accountLabel = signedIn ? 'My account' : 'Sign in'

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 border-b transition-colors ${
          overHero ? 'border-transparent bg-gradient-to-b from-night/80 to-transparent text-white' : 'border-line bg-surface text-ink'
        }`}
      >
        <div className="wrap flex h-16 items-center justify-between gap-2 lg:gap-8">
          <Link to="/" aria-label="Peak Bikes home" className="flex-shrink-0">
            <img src="/peak-bikes-logo.png" alt="" className={`h-7 w-auto object-contain sm:h-8 lg:h-9 ${overHero ? '' : 'brightness-0'}`} />
          </Link>

          <SearchField overHero={overHero} />

          <div className="flex items-center lg:gap-1">
            <button type="button" onClick={() => openSearch()} aria-label="Search" className={`${iconButton} lg:hidden`}>
              <Search size={20} />
            </button>
            <Link to={signedIn ? '/account' : '/login'} aria-label={accountLabel} title={accountLabel} className={`${iconButton} hidden sm:flex`}>
              <User size={20} />
            </Link>
            <Link to="/wishlist" aria-label={`Wishlist (${wishlist.length} items)`} title="Wishlist" className={`${iconButton} hidden sm:flex`}>
              <Heart size={20} />
              <Count value={wishlist.length} />
            </Link>
            <button type="button" onClick={openCart} aria-label={`Basket (${cartCount} items)`} title="Basket" className={iconButton}>
              <ShoppingCart size={20} />
              <Count value={cartCount} />
            </button>
            <button
              type="button"
              onClick={() => setMenuPath(pathname)}
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              aria-label="Open menu"
              className={`${iconButton} sm:ml-1 sm:w-auto sm:gap-2 sm:border sm:px-3.5 sm:text-sm sm:font-semibold ${overHero ? 'sm:border-white/60' : 'sm:border-line-strong sm:hover:border-ink'}`}
            >
              <span className="hidden sm:inline">Menu</span>
              <Menu size={22} />
            </button>
            <Link to={BOOKING_PATH} aria-label="Book a service" className="btn btn-primary ml-2 px-3 sm:px-5">
              <span className="sm:hidden">Book</span>
              <span className="hidden sm:inline">Book a service</span>
            </Link>
          </div>
        </div>
      </header>

      <ExploreNavigation open={menuOpen} onClose={() => setMenuPath(null)} signedIn={signedIn} />
    </>
  )
}
