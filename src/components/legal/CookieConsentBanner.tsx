'use client'

import React, { useState } from 'react'
import { ShieldCheck, SlidersHorizontal, X } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { GA_ID } from '@/lib/analytics'
import { useCookieConsent } from '@/context/CookieConsentContext'

export function CookieConsentBanner() {
  const {
    consent,
    isBannerVisible,
    isPreferencesOpen,
    openPreferences,
    closePreferences,
    acceptAll,
    rejectNonEssential,
    saveCustomConsent,
  } = useCookieConsent()

  const [functional, setFunctional] = useState(consent.functional)
  const [analytics, setAnalytics] = useState(consent.analytics)
  const [aiPersonalisation, setAiPersonalisation] = useState(consent.aiPersonalisation)

  if (!isBannerVisible && !isPreferencesOpen) return null

  return (
    <>
      {isBannerVisible && (
        <div
          role="region"
          aria-label="Cookie and Privacy Consent"
          className="fixed inset-x-2 bottom-2 z-[95] rounded-lg border border-line bg-surface p-3 shadow-[0_10px_30px_rgba(6,10,20,0.3)] sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-lg sm:p-5"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 hidden h-8 w-8 shrink-0 items-center justify-center rounded border border-brand/35 bg-brand/15 text-brand sm:flex">
              <ShieldCheck size={16} />
            </div>
            <div className="flex-1 space-y-2 sm:space-y-2.5">
              <div>
                <h2 className="sr-only text-sm font-normal text-ink sm:not-sr-only">
                  Your Privacy & Cookie Choices
                </h2>
                <p className="text-sm leading-snug text-body sm:hidden">
                  Essential cookies run your basket. With your OK we also personalise help{GA_ID ? ' and count visits' : ''}.{' '}
                  <Link to="/legal/cookies" className="text-brand underline">Cookie Policy</Link>
                </p>
                <p className="mt-1 hidden text-sm leading-relaxed text-body sm:block">
                  We use strictly necessary cookies for your basket and security. With your
                  permission, we also use session personalisation so our shopping assistant can
                  offer relevant bike comparisons and sizing help{GA_ID ? ', and Google Analytics to see which pages people use' : ''}.{' '}
                  <Link to="/legal/cookies" className="text-brand hover:underline">
                    Cookie Policy
                  </Link>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={acceptAll}
                  className="px-3.5 py-1.5 rounded bg-brand text-white font-semibold text-sm hover:opacity-90 transition-opacity"
                >
                  Accept All
                </button>
                <button
                  type="button"
                  onClick={rejectNonEssential}
                  className="px-3.5 py-1.5 rounded bg-sunken border border-line text-sm font-semibold text-ink hover:border-brand/40 transition-colors"
                >
                  Reject Non-Essential
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFunctional(consent.functional)
                    setAnalytics(consent.analytics)
                    setAiPersonalisation(consent.aiPersonalisation)
                    openPreferences()
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-sm text-body hover:text-ink transition-colors"
                >
                  <SlidersHorizontal size={12} /> Manage Preferences
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isPreferencesOpen && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-night/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Cookie and personalisation preferences"
        >
          <div className="w-full max-w-md bg-surface border border-line rounded-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-brand" />
                <h3 className="text-sm font-normal text-ink">
                  Privacy Preferences
                </h3>
              </div>
              <button
                type="button"
                onClick={closePreferences}
                className="w-7 h-7 rounded flex items-center justify-center text-body hover:text-ink hover:bg-sunken"
                aria-label="Close privacy preferences"
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="p-3 rounded bg-page border border-line flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-ink">Strictly Necessary</div>
                  <div className="text-muted">Basket, checkout, authentication & consent choice.</div>
                </div>
                <span className="text-sm text-brand">Always On</span>
              </div>

              <label className="p-3 rounded bg-page border border-line flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="font-medium text-ink">Personalisation</div>
                  <div className="text-muted">
                    Lets the shopping assistant use the bikes you have viewed to offer comparisons.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={aiPersonalisation}
                  onChange={(e) => setAiPersonalisation(e.target.checked)}
                  className="h-4 w-4 accent-brand"
                />
              </label>

              <label className="p-3 rounded bg-page border border-line flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="font-medium text-ink">Functional Preferences</div>
                  <div className="text-muted">Remembers UI preferences such as dismissed banners.</div>
                </div>
                <input
                  type="checkbox"
                  checked={functional}
                  onChange={(e) => setFunctional(e.target.checked)}
                  className="h-4 w-4 accent-brand"
                />
              </label>

              <label className="p-3 rounded bg-page border border-line flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="font-medium text-ink">Analytics</div>
                  <div className="text-muted">{GA_ID ? 'Google Analytics shows us which pages people use.' : 'Helps us measure storefront & assistant helpfulness.'}</div>
                </div>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="h-4 w-4 accent-brand"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={rejectNonEssential}
                className="px-3 py-1.5 rounded bg-sunken border border-line text-sm text-body hover:text-ink"
              >
                Reject All
              </button>
              <button
                type="button"
                onClick={() => saveCustomConsent({ functional, analytics, aiPersonalisation })}
                className="px-3.5 py-1.5 rounded bg-brand text-white font-semibold text-sm"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
