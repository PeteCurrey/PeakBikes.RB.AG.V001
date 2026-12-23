"use client"

import React, { useState, useEffect, useSyncExternalStore } from 'react'
import { Link } from "@/lib/next-link"
import { motion, AnimatePresence } from 'framer-motion'
import { X, ArrowRight } from 'lucide-react'

const subscribeToNothing = () => () => {}

function wasDismissedThisSession() {
  try {
    return Boolean(sessionStorage.getItem('pb-banner-dismissed'))
  } catch {
    return false
  }
}

export default function SiteWideBanner() {
  const [dismissed, setDismissed] = useState(false)
  const dismissedEarlier = useSyncExternalStore(subscribeToNothing, wasDismissedThisSession, () => false)
  const visible = !dismissed && !dismissedEarlier

  // Sync CSS custom property for dynamic header height offsets
  useEffect(() => {
    if (visible) {
      document.documentElement.style.setProperty('--pb-nav-height', '112px')
    } else {
      document.documentElement.style.setProperty('--pb-nav-height', '72px')
    }
  }, [visible])

  const dismiss = () => {
    setDismissed(true)
    try {
      sessionStorage.setItem('pb-banner-dismissed', '1')
    } catch {
      // ignore
    }
    document.documentElement.style.setProperty('--pb-nav-height', '72px')
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.25, 1, 0.5, 1] }}
          className="relative z-50 overflow-hidden bg-[#17191B] border-b border-white/10"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-center text-center relative pr-10 sm:pr-6">
            <p className="text-[#F7F7F5] text-xs sm:text-sm font-normal flex items-center flex-wrap justify-center gap-1.5 sm:gap-2">
              <span className="tracking-widest uppercase border border-[#739376]/70 bg-[#739376]/15 px-2 py-0.5 rounded-[2px] text-[10px] sm:text-[11px] font-semibold text-[#F7F7F5]">
                NEW SEASON
              </span>
              <span className="hidden md:inline text-[#E5E5E2]">
                Free UK delivery on orders over £50 · Specialist Workshop &amp; Mobile Servicing
              </span>
              <span className="inline md:hidden text-[#E5E5E2] text-xs">
                Free UK Delivery over £50 · Specialist Workshop
              </span>
              <Link
                to="/bikes"
                className="inline-flex items-center gap-1 text-[#F7F7F5] underline underline-offset-2 font-semibold text-[11px] sm:text-xs tracking-wide uppercase hover:text-[#739376] transition-colors ml-1"
              >
                Shop Now <ArrowRight size={12} />
              </Link>
            </p>

            <button
              onClick={dismiss}
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 p-1 text-[#E5E5E2]/80 hover:text-white hover:bg-white/10 rounded transition-colors"
              aria-label="Dismiss banner"
            >
              <X size={15} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
