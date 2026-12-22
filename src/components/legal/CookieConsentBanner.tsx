'use client'

import React, { useState } from 'react'
import { ShieldCheck, SlidersHorizontal, X } from 'lucide-react'
import { Link } from '@/lib/next-link'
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
          className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-lg z-[95] bg-av-panel/95 backdrop-blur-md border border-pb-border rounded-lg p-4 sm:p-5 shadow-[0_20px_50px_rgba(6,10,20,0.85)]"
        >
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded bg-av-accent/15 border border-av-accent/35 flex items-center justify-center text-av-accent shrink-0 mt-0.5">
              <ShieldCheck size={16} />
            </div>
            <div className="space-y-2.5 flex-1">
              <div>
                <h2 className="text-xs font-display font-light uppercase tracking-wider text-av-ivory">
                  Your Privacy & Cookie Choices
                </h2>
                <p className="text-xs text-av-mist leading-relaxed mt-1">
                  We use strictly necessary cookies for your basket and security. With your
                  permission, we also use session personalisation so our AI Shopping Assistant can
                  offer relevant bike comparisons and sizing help.{' '}
                  <Link to="/legal/cookies" className="text-av-accent hover:underline">
                    Cookie Policy
                  </Link>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={acceptAll}
                  className="px-3.5 py-1.5 rounded bg-av-accent text-av-abyss font-display font-700 text-xs uppercase tracking-wider hover:opacity-90 transition-opacity"
                >
                  Accept All
                </button>
                <button
                  type="button"
                  onClick={rejectNonEssential}
                  className="px-3.5 py-1.5 rounded bg-av-raised border border-pb-border text-xs font-display font-700 uppercase tracking-wider text-av-ivory hover:border-av-accent/40 transition-colors"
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
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-av-mist hover:text-av-ivory transition-colors"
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
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-pb-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Cookie and AI Personalisation Preferences"
        >
          <div className="w-full max-w-md bg-av-panel border border-pb-border rounded-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-pb-border pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-av-accent" />
                <h3 className="text-sm font-display font-light uppercase tracking-wider text-av-ivory">
                  Privacy Preferences
                </h3>
              </div>
              <button
                type="button"
                onClick={closePreferences}
                className="w-7 h-7 rounded flex items-center justify-center text-av-mist hover:text-av-ivory hover:bg-av-raised"
                aria-label="Close privacy preferences"
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded bg-av-canvas border border-pb-border flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-av-ivory">Strictly Necessary</div>
                  <div className="text-av-graphite">Basket, checkout, authentication & consent choice.</div>
                </div>
                <span className="text-[11px] uppercase tracking-wider text-av-accent">Always On</span>
              </div>

              <label className="p-3 rounded bg-av-canvas border border-pb-border flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="font-medium text-av-ivory">AI Assistant Context & Personalisation</div>
                  <div className="text-av-graphite">
                    Allows the AI assistant to notice recently viewed bikes & offer relevant comparisons.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={aiPersonalisation}
                  onChange={(e) => setAiPersonalisation(e.target.checked)}
                  className="h-4 w-4 accent-[#2DD4BF]"
                />
              </label>

              <label className="p-3 rounded bg-av-canvas border border-pb-border flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="font-medium text-av-ivory">Functional Preferences</div>
                  <div className="text-av-graphite">Remembers UI preferences such as dismissed banners.</div>
                </div>
                <input
                  type="checkbox"
                  checked={functional}
                  onChange={(e) => setFunctional(e.target.checked)}
                  className="h-4 w-4 accent-[#2DD4BF]"
                />
              </label>

              <label className="p-3 rounded bg-av-canvas border border-pb-border flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="font-medium text-av-ivory">Aggregate Analytics</div>
                  <div className="text-av-graphite">Helps us measure storefront & assistant helpfulness.</div>
                </div>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="h-4 w-4 accent-[#2DD4BF]"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-pb-border">
              <button
                type="button"
                onClick={rejectNonEssential}
                className="px-3 py-1.5 rounded bg-av-raised border border-pb-border text-xs text-av-mist hover:text-av-ivory"
              >
                Reject All
              </button>
              <button
                type="button"
                onClick={() => saveCustomConsent({ functional, analytics, aiPersonalisation })}
                className="px-3.5 py-1.5 rounded bg-av-accent text-av-abyss font-display font-700 text-xs uppercase tracking-wider"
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
