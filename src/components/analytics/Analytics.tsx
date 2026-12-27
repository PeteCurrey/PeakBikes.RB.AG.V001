"use client"

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useCookieConsent } from '@/context/CookieConsentContext'
import { GA_ID, publicAddress, removeAnalyticsCookies, startAnalytics } from '@/lib/analytics'

declare global {
  interface Window { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void }
}

/** Google Analytics. Nothing is loaded or stored until the visitor says yes, and a "no" later undoes it. */
export function Analytics() {
  const { consent } = useCookieConsent()
  const pathname = usePathname()
  const lastPage = useRef('')
  const allowed = Boolean(GA_ID) && consent.analytics

  useEffect(() => {
    if (!GA_ID) return
    ;(window as any)[`ga-disable-${GA_ID}`] = !allowed
    if (!allowed) {
      lastPage.current = ''
      removeAnalyticsCookies()
      return
    }
    const page = publicAddress(window.location.origin, pathname)
    if (!page || lastPage.current === page) return
    startAnalytics(page)
    // Every later event carries the cleaned address too, never the one in the address bar
    window.gtag!('set', { page_location: page, page_referrer: lastPage.current || undefined })
    window.gtag!('event', 'page_view', { page_location: page, page_title: document.title })
    lastPage.current = page
  }, [allowed, pathname])

  return null
}
