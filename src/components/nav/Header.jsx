"use client"

import React, { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronDown, Heart, Menu, Search, ShoppingCart, User } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { PEAK_MEGA_MENU } from '@/data/mega-menu'
import { useCart } from '../../context/CartContext.jsx'
import { useStorefrontCatalogue } from '../../context/StorefrontCatalogueContext.jsx'
import { ExploreNavigation } from './ExploreNavigation'

export const BOOKING_PATH = '/services/workshop-booking'

const iconButton =
  'relative flex h-11 w-11 items-center justify-center rounded text-body transition-colors hover:bg-page hover:text-ink'

function Count({ value }) {
  if (!value) return null
  return (
    <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-semibold text-white">
      {value}
    </span>
  )
}

function SearchField() {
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
        className="h-11 w-full rounded border border-line-strong bg-surface pl-4 pr-12 text-base text-ink placeholder:text-muted focus:border-brand"
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-body hover:text-ink"
      >
        <Search size={18} />
      </button>
    </form>
  )
}

function CategoryItem({ category, open, onOpen, onClose, current }) {
  const panelId = `nav-${category.id}`
  return (
    <li onMouseEnter={onOpen} onMouseLeave={onClose} className="flex h-full items-center">
      <Link
        to={category.href}
        onClick={onClose}
        aria-current={current ? 'page' : undefined}
        className={`flex h-full items-center border-b-2 pt-0.5 text-sm font-medium transition-colors hover:text-brand ${
          current ? 'border-brand text-brand' : 'border-transparent text-ink'
        }`}
      >
        {category.shortLabel}
      </Link>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${category.shortLabel} menu`}
        onClick={open ? onClose : onOpen}
        className="flex h-8 w-6 items-center justify-center text-muted hover:text-ink"
      >
        <ChevronDown size={14} />
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-t border-line bg-surface shadow-lg"
      >
        <div className="wrap flex gap-12 py-8">
          {category.columns.map((column) => (
            <div key={column.heading} className="w-64">
              <p className="mb-3 text-sm font-semibold text-ink">{column.heading}</p>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link to={link.href} onClick={onClose} className="group block py-2">
                      <span className="block text-sm font-medium text-ink group-hover:text-brand group-hover:underline">
                        {link.label}
                      </span>
                      {link.detail && <span className="block text-sm text-muted">{link.detail}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </li>
  )
}

export default function Header() {
  const pathname = usePathname()
  const { openCart, openSearch, cartCount, wishlist } = useCart()
  const { delivery } = useStorefrontCatalogue()
  const [openId, setOpenId] = useState(null)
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
    if (!openId) return
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openId])

  const isCurrent = (href) => pathname === href || pathname?.startsWith(`${href}/`)
  const accountLabel = signedIn ? 'My account' : 'Sign in'

  const categoryItem = (category) => (
    <CategoryItem
      key={category.id}
      category={category}
      current={isCurrent(category.href)}
      open={openId === category.id}
      onOpen={() => setOpenId(category.id)}
      onClose={() => setOpenId(null)}
    />
  )

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 border-b border-line bg-surface text-ink">
        <div className="wrap flex h-16 items-center justify-between gap-3 lg:gap-8">
          <Link to="/" aria-label="Peak Bikes home" className="flex-shrink-0">
            <img src="/peak-bikes-logo.png" alt="" className="h-8 w-auto object-contain brightness-0 lg:h-9" />
          </Link>

          <SearchField />

          <div className="flex items-center lg:gap-1">
            <button type="button" onClick={() => openSearch()} aria-label="Search" className={`${iconButton} lg:hidden`}>
              <Search size={20} />
            </button>
            <Link to={signedIn ? '/account' : '/login'} aria-label={accountLabel} title={accountLabel} className={`${iconButton} hidden sm:flex`}>
              <User size={20} />
            </Link>
            <Link to="/wishlist" aria-label={`Wishlist (${wishlist.length} items)`} title="Wishlist" className={iconButton}>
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
              className={`${iconButton} lg:ml-2 lg:w-auto lg:gap-2 lg:border lg:border-line-strong lg:px-3.5 lg:text-sm lg:font-semibold lg:hover:border-ink`}
            >
              <span className="hidden lg:inline">Menu</span>
              <Menu size={22} />
            </button>
            <Link to={BOOKING_PATH} className="btn btn-primary ml-3 hidden lg:inline-flex">
              Book a service
            </Link>
          </div>
        </div>

        {/* Desktop: every shop category and the workshop, side by side */}
        <nav aria-label="Main" className="relative hidden h-12 border-t border-line lg:block">
          <div className="wrap flex h-full items-center justify-between">
            <ul className="flex h-full items-center gap-4 xl:gap-6">
              {PEAK_MEGA_MENU.filter((c) => c.id !== 'services').map(categoryItem)}
              <li aria-hidden="true" className="h-5 w-px bg-line-strong" />
              {PEAK_MEGA_MENU.filter((c) => c.id === 'services').map(categoryItem)}
            </ul>
            {delivery?.freeFromGbp > 0 && <p className="hidden text-sm text-muted xl:block">Free delivery on small parcels from £{delivery.freeFromGbp}</p>}
          </div>
        </nav>

        {/* Phone and tablet: the two halves of the business, plus booking */}
        <nav aria-label="Main" className="grid h-12 grid-cols-3 border-t border-line text-sm font-semibold lg:hidden">
          <Link to="/bikes" className="flex items-center justify-center border-r border-line hover:bg-page">Shop</Link>
          <Link to="/services" className="flex items-center justify-center hover:bg-page">Workshop</Link>
          <Link to={BOOKING_PATH} className="flex items-center justify-center bg-brand text-white hover:bg-brand-dark">
            Book a service
          </Link>
        </nav>
      </header>

      <ExploreNavigation open={menuOpen} onClose={() => setMenuPath(null)} signedIn={signedIn} />
    </>
  )
}
