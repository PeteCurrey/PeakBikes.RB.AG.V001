'use client'

import React, { useEffect, useRef } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { PEAK_MEGA_MENU } from '@/data/mega-menu'

interface ExploreNavigationProps {
  open: boolean
  onClose: () => void
  signedIn: boolean
}

/** Full-screen menu for phones and tablets. The native dialog keeps focus inside and closes on Escape. */
export function ExploreNavigation({ open, onClose, signedIn }: ExploreNavigationProps) {
  const ref = useRef<HTMLDialogElement>(null)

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

  return (
    <dialog
      ref={ref}
      id="main-menu"
      aria-label="Menu"
      onClose={onClose}
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-y-auto overscroll-contain bg-surface p-0 text-ink"
    >
      <div className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-line bg-surface px-5 sm:px-8">
        <p className="text-lg font-semibold">Menu</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="flex h-11 w-11 items-center justify-center rounded text-body hover:bg-page hover:text-ink"
        >
          <X size={22} />
        </button>
      </div>

      <nav aria-label="Menu" className="px-5 pb-12 sm:px-8">
        <Link href="/services/workshop-booking" onClick={onClose} className="btn btn-primary my-5 w-full">
          Book a service
        </Link>

        {PEAK_MEGA_MENU.map((category) => (
          <details key={category.id} className="group border-t border-line">
            <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between text-lg font-medium [&::-webkit-details-marker]:hidden">
              {category.label}
              <ChevronDown size={20} className="text-muted transition-transform group-open:rotate-180" />
            </summary>
            <div className="pb-6">
              <Link href={category.href} onClick={onClose} className="block py-2.5 text-base font-semibold text-brand">
                {category.id === 'services' ? 'See the workshop' : `See all: ${category.label}`}
              </Link>
              {category.columns.map((column) => (
                <div key={column.heading} className="mt-3">
                  <p className="text-sm font-semibold text-muted">{column.heading}</p>
                  <ul>
                    {column.links.map((link) => (
                      <li key={link.href + link.label}>
                        <Link href={link.href} onClick={onClose} className="block py-2.5 text-base text-ink">
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </details>
        ))}

        <ul className="border-t border-line pt-4 text-base">
          <li><Link href={signedIn ? '/account' : '/login'} onClick={onClose} className="block py-2.5">{signedIn ? 'My account' : 'Sign in'}</Link></li>
          <li><Link href="/wishlist" onClick={onClose} className="block py-2.5">Wishlist</Link></li>
          <li><Link href="/info/contact" onClick={onClose} className="block py-2.5">Contact us</Link></li>
        </ul>
      </nav>
    </dialog>
  )
}
