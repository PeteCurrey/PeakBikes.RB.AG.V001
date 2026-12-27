'use client'

import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, ChevronDown, X } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { PEAK_MEGA_MENU, type MegaMenuCategory } from '@/data/mega-menu'
import { ConceptLabel } from '@/components/ui/ConceptLabel'
import { Photo } from '@/components/ui/Photo'

interface ExploreNavigationProps {
  open: boolean
  onClose: () => void
  signedIn: boolean
}

const overviewLabel = (category: MegaMenuCategory) =>
  category.id === 'services' ? 'See the workshop' : `See all: ${category.label}`

const columnHeading = 'text-xs font-semibold uppercase tracking-[0.16em] text-on-dark-soft'

function Columns({ category, onClose }: { category: MegaMenuCategory; onClose: () => void }) {
  return (
    <>
      {category.columns.map((column) => (
        <div key={column.heading}>
          <p className={`mb-3 ${columnHeading}`}>{column.heading}</p>
          <ul>
            {column.links.map((link) => (
              <li key={link.href + link.label}>
                <Link
                  href={link.href}
                  onClick={onClose}
                  className="group/item -mx-3 block rounded border border-transparent px-3 py-2.5 transition-colors hover:border-white/15 hover:bg-white/5"
                >
                  <span className="flex items-center justify-between gap-2 text-base text-on-dark group-hover/item:text-brand-pale">
                    {link.label}
                    <ArrowUpRight size={14} aria-hidden="true" className="flex-shrink-0 opacity-0 group-hover/item:opacity-100" />
                  </span>
                  {link.detail && <span className="mt-0.5 hidden text-sm text-on-dark-soft lg:block">{link.detail}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  )
}

/**
 * The full-screen menu: a category rail, link columns and a picture on wide screens,
 * an accordion on small ones. The native dialog keeps focus inside and closes on Escape.
 */
export function ExploreNavigation({ open, onClose, signedIn }: ExploreNavigationProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [activeId, setActiveId] = useState(PEAK_MEGA_MENU[0].id)
  const active = PEAK_MEGA_MENU.find((category) => category.id === activeId) ?? PEAK_MEGA_MENU[0]

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || !open) return
    dialog.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
      dialog.close()
    }
  }, [open])

  const account = [
    { href: signedIn ? '/account' : '/login', label: signedIn ? 'My account' : 'Sign in' },
    { href: '/wishlist', label: 'Wishlist' },
    { href: '/info/contact', label: 'Contact us' },
  ]

  return (
    <dialog
      ref={ref}
      id="main-menu"
      aria-label="Menu"
      onClose={onClose}
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none flex-col overflow-hidden bg-night p-0 text-on-dark open:flex"
    >
      <div className="flex h-16 flex-shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5 sm:px-8 lg:h-[72px] lg:px-10">
        <Link href="/" onClick={onClose} aria-label="Peak Bikes home">
          <img src="/peak-bikes-logo.png" alt="" className="h-8 w-auto object-contain" />
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/services/workshop-booking" onClick={onClose} className="btn btn-primary hidden sm:inline-flex">
            Book a service
          </Link>
          <button type="button" onClick={onClose} aria-label="Close menu" className="btn btn-on-dark px-3.5">
            <span className="hidden sm:inline">Close</span>
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Phones and tablets */}
      <nav aria-label="Menu" className="flex-1 overflow-y-auto overscroll-contain px-5 pb-12 sm:px-8 lg:hidden">
        <Link href="/services/workshop-booking" onClick={onClose} className="btn btn-primary my-5 w-full sm:hidden">
          Book a service
        </Link>
        {PEAK_MEGA_MENU.map((category) => (
          <details key={category.id} className="group border-t border-white/15">
            <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between text-lg [&::-webkit-details-marker]:hidden">
              {category.label}
              <ChevronDown size={20} className="text-brand-light transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-4 pb-6">
              <Link href={category.href} onClick={onClose} className="block py-2.5 text-base font-semibold text-brand-pale">
                {overviewLabel(category)}
              </Link>
              <Columns category={category} onClose={onClose} />
            </div>
          </details>
        ))}
        <ul className="border-t border-white/15 pt-4 text-base">
          {account.map((item) => (
            <li key={item.label}>
              <Link href={item.href} onClick={onClose} className="block py-2.5">{item.label}</Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Wide screens */}
      <div className="hidden min-h-0 flex-1 lg:flex">
        <div className="flex w-[280px] flex-shrink-0 flex-col justify-between gap-8 overflow-y-auto border-r border-white/10 px-6 py-8 xl:w-[320px] xl:px-8">
          <ul className="space-y-1">
            {PEAK_MEGA_MENU.map((category) => {
              const current = category.id === active.id
              return (
                <li key={category.id}>
                  <button
                    type="button"
                    aria-pressed={current}
                    onMouseEnter={() => setActiveId(category.id)}
                    onFocus={() => setActiveId(category.id)}
                    onClick={() => setActiveId(category.id)}
                    className={`flex w-full items-center justify-between rounded px-4 py-3 text-left text-lg transition-colors ${
                      current ? 'bg-night-raised text-white' : 'text-on-dark-soft hover:text-white'
                    }`}
                  >
                    {category.label}
                    <ArrowRight size={16} aria-hidden="true" className={current ? 'text-brand-light' : 'opacity-0'} />
                  </button>
                </li>
              )
            })}
          </ul>
          <ul className="border-t border-white/10 pt-5 text-sm text-on-dark-soft">
            {account.map((item) => (
              <li key={item.label}>
                <Link href={item.href} onClick={onClose} className="block py-2 hover:text-white">{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <section aria-label={active.label} className="min-w-0 flex-1 overflow-y-auto px-10 py-10 xl:px-14">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-light">{active.label}</p>
          <Link href={active.href} onClick={onClose} className="group mt-2 inline-flex items-center gap-2.5 text-3xl font-light text-white hover:text-brand-pale">
            {overviewLabel(active)}
            <ArrowRight size={22} className="transition-transform group-hover:translate-x-1" />
          </Link>
          <div className="mt-8 grid grid-cols-2 gap-8 2xl:grid-cols-3">
            <Columns category={active} onClose={onClose} />
          </div>
        </section>

        <div className="relative hidden w-[320px] flex-shrink-0 border-l border-white/10 xl:block 2xl:w-[380px]">
          {/* Loaded only while the menu is open, so pages do not download eight pictures */}
          {open && (
            <>
              <Photo src={active.feature.image} alt={active.feature.imageAlt} sizes="380px" className={`absolute inset-0 h-full w-full object-cover ${active.feature.focusRight ? 'object-[80%_center]' : ''}`} />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-night via-night/80 to-night/10" />
              {active.feature.concept && <ConceptLabel className="right-3 top-3" />}
              <div className="absolute inset-x-0 bottom-0 p-8">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-light">{active.feature.eyebrow}</p>
                <p className="mt-2 text-xl font-light text-white">{active.feature.title}</p>
                <p className="mt-2 text-sm text-on-dark-soft">{active.feature.body}</p>
                <Link href={active.feature.href} onClick={onClose} className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand-pale underline-offset-4 hover:underline">
                  {active.feature.cta} <ArrowRight size={14} />
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}
