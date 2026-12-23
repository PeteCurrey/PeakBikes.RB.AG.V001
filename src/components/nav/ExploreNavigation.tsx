'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Link } from '@/lib/next-link'
import { ArrowRight, ArrowUpRight, X } from 'lucide-react'
import { PEAK_MEGA_MENU } from '@/data/mega-menu'

interface ExploreNavigationProps {
  open: boolean
  onClose: () => void
}

function PeakWordmark() {
  return (
    <img
      src="/peak-bikes-logo.png"
      alt="Peak Bikes"
      className="h-8 w-auto object-contain"
    />
  )
}

export function ExploreNavigation({ open, onClose }: ExploreNavigationProps) {
  const [activeId, setActiveId] = useState<string>(PEAK_MEGA_MENU[0].id)
  const [mobileExpandedId, setMobileExpandedId] = useState<string | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  const handleClose = React.useCallback(() => {
    setActiveId(PEAK_MEGA_MENU[0].id)
    setMobileExpandedId(null)
    onClose()
  }, [onClose])

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => closeBtnRef.current?.focus(), 120)
      return () => clearTimeout(t)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, handleClose])

  return (
    <div
      id="peak-mega-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Peak Bikes Full-Screen Navigation"
      aria-hidden={!open}
      className={`fixed inset-0 z-[60] bg-[#060A14]/95 backdrop-blur-2xl transition-all duration-300 ${
        open
          ? 'visible pointer-events-auto opacity-100'
          : 'invisible pointer-events-none opacity-0'
      }`}
      style={{ height: '100dvh' }}
    >
      {/* Subtle Nocturne ambient glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 left-1/4 h-[480px] w-[520px] rounded-full bg-[#111A2E]/70 blur-[130px]" />
        <div className="absolute bottom-0 right-10 h-[360px] w-[420px] rounded-full bg-[#739376]/10 blur-[140px]" />
      </div>

      {/* Top Bar inside Mega Menu */}
      <div className="relative z-10 flex h-[72px] items-center justify-between border-b border-white/10 bg-[#060A14]/90 px-5 sm:px-8 lg:px-10">
        <Link href="/" onClick={onClose} tabIndex={open ? 0 : -1}>
          <PeakWordmark />
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href="/services/workshop-booking"
            onClick={onClose}
            tabIndex={open ? 0 : -1}
            className="hidden rounded-[2px] border border-white/20 px-4 py-2 text-xs font-light uppercase tracking-[0.14em] text-av-mist transition-colors hover:border-av-accent hover:text-av-ivory sm:inline-flex"
          >
            Book a Service
          </Link>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            tabIndex={open ? 0 : -1}
            aria-label="Close navigation"
            className="group flex items-center gap-2.5 rounded-[2px] border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-light uppercase tracking-[0.16em] text-av-ivory transition-colors hover:border-av-accent hover:bg-white/10"
          >
            <span className="hidden sm:inline">Close</span>
            <X className="h-4 w-4 text-av-accent" />
          </button>
        </div>
      </div>

      {/* Mobile Accordion (< lg) */}
      <div className="absolute inset-0 overflow-y-auto pt-[72px] lg:hidden">
        <div className="space-y-2 px-5 pb-24 pt-6">
          <div className="divide-y divide-white/10 border-y border-white/10">
            {PEAK_MEGA_MENU.map((cat) => {
              const expanded = mobileExpandedId === cat.id
              return (
                <div key={cat.id} className="py-1">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setMobileExpandedId(expanded ? null : cat.id)}
                    tabIndex={open ? 0 : -1}
                    className="flex w-full items-center justify-between py-3.5 text-left"
                  >
                    <span className="text-lg font-light text-av-ivory">{cat.label}</span>
                    <ArrowRight
                      className={`h-4 w-4 text-av-accent transition-transform duration-200 ${
                        expanded ? 'rotate-90' : ''
                      }`}
                    />
                  </button>

                  {expanded && (
                    <div className="space-y-5 pb-5 pl-2">
                      <Link
                        href={cat.href}
                        onClick={onClose}
                        tabIndex={open ? 0 : -1}
                        className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-av-accent"
                      >
                        {cat.id === 'bikes' ? 'Shop Bikes Hub' : `All ${cat.label}`}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      {cat.columns.map((col) => (
                        <div key={col.heading}>
                          <p className="mb-2 text-[11px] font-light uppercase tracking-[0.16em] text-av-graphite">
                            {col.heading}
                          </p>
                          <ul className="space-y-2">
                            {col.links.map((link) => (
                              <li key={`${link.href}-${link.label}`}>
                                <Link
                                  href={link.href}
                                  onClick={onClose}
                                  tabIndex={open ? 0 : -1}
                                  className="block py-1 text-sm font-light text-av-mist hover:text-av-ivory"
                                >
                                  {link.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Desktop Full-Screen Layout (>= lg) */}
      <div className="hidden h-[calc(100dvh-72px)] lg:flex">
        {/* Left Category Rail */}
        <aside className="flex w-[280px] shrink-0 flex-col justify-between border-r border-white/10 bg-[#060A14]/60 px-6 py-10 xl:w-[320px] xl:px-8">
          <nav aria-label="Store categories" className="space-y-1">
            {PEAK_MEGA_MENU.map((cat) => {
              const isActive = cat.id === activeId
              return (
                <button
                  key={cat.id}
                  type="button"
                  onMouseEnter={() => setActiveId(cat.id)}
                  onFocus={() => setActiveId(cat.id)}
                  onClick={() => setActiveId(cat.id)}
                  tabIndex={open ? 0 : -1}
                  className={`group flex w-full items-center justify-between rounded-[2px] px-4 py-3 text-left transition-all duration-200 ${
                    isActive
                      ? 'bg-white/[0.06] text-av-ivory'
                      : 'text-av-mist hover:bg-white/[0.03] hover:text-av-ivory'
                  }`}
                >
                  <span className="text-lg font-light tracking-tight">{cat.label}</span>
                  <ArrowRight
                    className={`h-4 w-4 transition-all duration-200 ${
                      isActive
                        ? 'translate-x-0 text-av-accent opacity-100'
                        : '-translate-x-1 text-av-graphite opacity-0 group-hover:translate-x-0 group-hover:opacity-60'
                    }`}
                  />
                </button>
              )
            })}
          </nav>

          <div className="border-t border-white/10 pt-6">
            <p className="text-[11px] font-light uppercase tracking-[0.16em] text-av-graphite">
              Peak Bikes
            </p>
            <p className="mt-1.5 text-xs font-light text-av-mist">
              Free delivery on orders of £50 or more.
            </p>
          </div>
        </aside>

        {/* Right Panel: Multi-Column Links + Feature Image Plate */}
        <div className="relative flex-1 overflow-hidden">
          {PEAK_MEGA_MENU.map((cat) => {
            const isActive = cat.id === activeId
            return (
              <div
                key={cat.id}
                role="region"
                aria-label={cat.label}
                className={`absolute inset-0 flex overflow-y-auto transition-all duration-300 ${
                  isActive
                    ? 'pointer-events-auto translate-x-0 opacity-100'
                    : 'pointer-events-none translate-x-3 opacity-0'
                }`}
              >
                <div className="flex-1 px-10 py-10 xl:px-14">
                  <div className="mb-8">
                    <span className="text-[12px] font-light uppercase tracking-[0.16em] text-av-accent">
                      {cat.label}
                    </span>
                    <div className="mt-2">
                      <Link
                        href={cat.href}
                        onClick={onClose}
                        tabIndex={isActive && open ? 0 : -1}
                        className="group inline-flex items-center gap-2.5 text-2xl font-light text-av-ivory transition-colors hover:text-av-accent xl:text-3xl"
                      >
                        <span>{cat.id === 'bikes' ? 'Shop Bikes Editorial Hub' : `All ${cat.label}`}</span>
                        <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
                      </Link>
                    </div>
                  </div>

                  <div
                    className={`grid gap-8 ${
                      cat.columns.length >= 3
                        ? 'grid-cols-2 xl:grid-cols-3'
                        : cat.columns.length === 2
                        ? 'grid-cols-2'
                        : 'grid-cols-1 max-w-md'
                    }`}
                  >
                    {cat.columns.map((col) => (
                      <div key={col.heading}>
                        <p className="mb-4 text-[11px] font-light uppercase tracking-[0.16em] text-av-graphite">
                          {col.heading}
                        </p>
                        <ul className="space-y-1">
                          {col.links.map((link) => (
                            <li key={`${link.href}-${link.label}`}>
                              <Link
                                href={link.href}
                                onClick={onClose}
                                tabIndex={isActive && open ? 0 : -1}
                                className="group/item -mx-3 block rounded-[2px] border border-transparent px-3 py-2 transition-colors hover:border-white/10 hover:bg-white/[0.05]"
                              >
                                <span className="flex items-center justify-between gap-2 text-sm font-light text-av-ivory group-hover/item:text-av-accent">
                                  <span>{link.label}</span>
                                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover/item:opacity-100" />
                                </span>
                                {link.detail && (
                                  <span className="mt-0.5 block text-xs font-light leading-snug text-av-graphite">
                                    {link.detail}
                                  </span>
                                )}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right-hand Feature Image Plate */}
                <div className="relative hidden w-[320px] shrink-0 border-l border-white/10 xl:block 2xl:w-[370px]">
                  <img
                    src={cat.feature.image}
                    alt={cat.feature.imageAlt}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060A14] via-[#060A14]/80 to-[#060A14]/25" />
                  <div className="absolute inset-x-0 bottom-0 p-8">
                    <span className="text-[11px] font-light uppercase tracking-[0.16em] text-av-accent">
                      {cat.feature.eyebrow}
                    </span>
                    <p className="mt-2 text-lg font-light text-av-ivory">{cat.feature.title}</p>
                    <p className="mt-2.5 text-xs font-light leading-relaxed text-av-mist">
                      {cat.feature.body}
                    </p>
                    <Link
                      href={cat.feature.href}
                      onClick={onClose}
                      tabIndex={isActive && open ? 0 : -1}
                      className="mt-5 inline-flex items-center gap-1.5 text-xs font-light uppercase tracking-[0.14em] text-av-accent hover:underline"
                    >
                      {cat.feature.cta}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
