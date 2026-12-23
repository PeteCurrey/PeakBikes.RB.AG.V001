'use client'

import React, { createContext, useContext, useState, useCallback, useEffect, useSyncExternalStore } from 'react'
import { GA_ID } from '@/lib/analytics'

export interface CookieConsentState {
  status: 'pending' | 'accepted_all' | 'rejected_non_essential' | 'custom'
  essential: true
  functional: boolean
  analytics: boolean
  aiPersonalisation: boolean
  updatedAt: string | null
}

interface CookieConsentContextValue {
  consent: CookieConsentState
  isBannerVisible: boolean
  isPreferencesOpen: boolean
  openPreferences: () => void
  closePreferences: () => void
  acceptAll: () => void
  rejectNonEssential: () => void
  saveCustomConsent: (prefs: {
    functional: boolean
    analytics: boolean
    aiPersonalisation: boolean
  }) => void
  withdrawAllNonEssential: () => void
}

/** Analytics asks for more than before, so an earlier "yes" does not count for it. */
export const CONSENT_STORAGE_KEY = GA_ID ? 'pb_cookie_consent_v2' : 'pb_cookie_consent_v1'
const CONSENT_EVENT = 'pb_cookie_consent_changed'

const DEFAULT_CONSENT: CookieConsentState = {
  status: 'pending',
  essential: true,
  functional: false,
  analytics: false,
  aiPersonalisation: false,
  updatedAt: null,
}

let cachedRaw: string | null = null
let cachedState: CookieConsentState = DEFAULT_CONSENT

function getClientConsentSnapshot(): CookieConsentState {
  if (typeof window === 'undefined') return DEFAULT_CONSENT
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY)
    if (raw === cachedRaw) return cachedState
    cachedRaw = raw
    if (!raw) {
      cachedState = DEFAULT_CONSENT
      return cachedState
    }
    const parsed = JSON.parse(raw)
    if (
      parsed &&
      typeof parsed === 'object' &&
      ['pending', 'accepted_all', 'rejected_non_essential', 'custom'].includes(parsed.status)
    ) {
      cachedState = {
        status: parsed.status,
        essential: true,
        functional: Boolean(parsed.functional),
        analytics: Boolean(parsed.analytics),
        aiPersonalisation: Boolean(parsed.aiPersonalisation),
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
      }
      return cachedState
    }
  } catch {
    // ignore storage errors
  }
  cachedState = DEFAULT_CONSENT
  return cachedState
}

function getServerConsentSnapshot(): CookieConsentState {
  return DEFAULT_CONSENT
}

function subscribeConsent(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const onChange = () => callback()
  window.addEventListener(CONSENT_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CONSENT_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

const emptySubscribe = () => () => {}

const CookieConsentContext = createContext<CookieConsentContextValue | null>(null)

export function CookieConsentProvider({ children }: { children: React.ReactNode }) {
  const consent = useSyncExternalStore(
    subscribeConsent,
    getClientConsentSnapshot,
    getServerConsentSnapshot
  )
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false)

  const persistConsent = useCallback((next: CookieConsentState) => {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next))
      window.dispatchEvent(new Event(CONSENT_EVENT))
    } catch {
      // ignore
    }
  }, [])

  // Purge any non-essential session tracking immediately when aiPersonalisation is not granted
  useEffect(() => {
    if (!isHydrated) return
    if (!consent.aiPersonalisation) {
      try {
        sessionStorage.removeItem('pb_visitor_trail_v1')
        sessionStorage.removeItem('pb_brand_attribution')
        sessionStorage.removeItem('pb_chat_dismissed_nudges_v1')
      } catch {
        // ignore
      }
    }
  }, [consent.aiPersonalisation, isHydrated])

  const acceptAll = useCallback(() => {
    persistConsent({
      status: 'accepted_all',
      essential: true,
      functional: true,
      analytics: true,
      aiPersonalisation: true,
      updatedAt: new Date().toISOString(),
    })
    setIsPreferencesOpen(false)
  }, [persistConsent])

  const rejectNonEssential = useCallback(() => {
    persistConsent({
      status: 'rejected_non_essential',
      essential: true,
      functional: false,
      analytics: false,
      aiPersonalisation: false,
      updatedAt: new Date().toISOString(),
    })
    setIsPreferencesOpen(false)
  }, [persistConsent])

  const saveCustomConsent = useCallback(
    (prefs: { functional: boolean; analytics: boolean; aiPersonalisation: boolean }) => {
      persistConsent({
        status: 'custom',
        essential: true,
        functional: prefs.functional,
        analytics: prefs.analytics,
        aiPersonalisation: prefs.aiPersonalisation,
        updatedAt: new Date().toISOString(),
      })
      setIsPreferencesOpen(false)
    },
    [persistConsent]
  )

  const withdrawAllNonEssential = useCallback(() => {
    rejectNonEssential()
  }, [rejectNonEssential])

  const isBannerVisible = isHydrated && consent.status === 'pending' && !isPreferencesOpen

  return (
    <CookieConsentContext.Provider
      value={{
        consent,
        isBannerVisible,
        isPreferencesOpen,
        openPreferences: () => setIsPreferencesOpen(true),
        closePreferences: () => setIsPreferencesOpen(false),
        acceptAll,
        rejectNonEssential,
        saveCustomConsent,
        withdrawAllNonEssential,
      }}
    >
      {children}
    </CookieConsentContext.Provider>
  )
}

export function useCookieConsent() {
  const ctx = useContext(CookieConsentContext)
  if (!ctx) {
    throw new Error('useCookieConsent must be used within a CookieConsentProvider')
  }
  return ctx
}
