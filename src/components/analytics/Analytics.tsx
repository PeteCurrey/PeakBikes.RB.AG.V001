"use client"

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useCookieConsent } from '@/context/CookieConsentContext'
import { GA_ID, publicAddress, removeAnalyticsCookies } from '@/lib/analytics'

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
    if (!window.gtag) {
      window.dataLayer = []
      // Google's script reads the arguments object itself, so this cannot be an arrow function
      window.gtag = function gtag() { window.dataLayer!.push(arguments) } // eslint-disable-line prefer-rest-params
      window.gtag('js', new Date())
      window.gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false })
      const from = document.referrer ? new URL(document.referrer) : null
      window.gtag('config', GA_ID, { send_page_view: false, page_location: page, page_referrer: from && from.origin !== window.location.origin ? from.origin : '' })
      const script = document.createElement('script')
      script.async = true
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`
      document.head.append(script)
    }
    // Every later event carries the cleaned address too, never the one in the address bar
    window.gtag('set', { page_location: page, page_referrer: lastPage.current || undefined })
    window.gtag('event', 'page_view', { page_location: page, page_title: document.title })
    lastPage.current = page
  }, [allowed, pathname])

  return null
}
