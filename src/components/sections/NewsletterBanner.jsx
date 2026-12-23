"use client"

import React, { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, Mail, CheckCircle } from 'lucide-react'

const CONSENT =
  'Email me Peak Bikes news about bikes, parts and workshop offers. I can unsubscribe at any time.'

export default function NewsletterBanner() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [focused, setFocused] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, consent }),
      })
      const data = await res.json()
      if (data.ok) setSubmitted(true)
      else setError(data.error || 'We could not save that. Please try again.')
    } catch {
      setError('We could not save that. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="relative py-16 sm:py-20 bg-[#17191B] text-[#F7F7F5] overflow-hidden">
      {/* Subtle dark gradient background */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#17191B] via-[#17191B]/95 to-[#17191B]/80" />

      <div className="relative max-w-7xl mx-auto px-6">
        <div className="max-w-xl">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-[#739376] mb-3 flex items-center gap-2">
              <Mail size={13} />
              Newsletter
            </p>
            <h2 className="text-3xl sm:text-5xl font-light tracking-tight text-white mb-3">
              Trail Notes &amp; Stock Drops
            </h2>
            <p className="text-[#E5E5E2] text-base mb-6 leading-relaxed">
              Be first to hear about new bike arrivals, seasonal workshop offers, and technical riding guides from our Chesterfield team.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.15 }}
          >
            {!submitted ? (
              <form onSubmit={handleSubmit} className="max-w-md">
                <div className="flex gap-0">
                <div className="flex-1 relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    placeholder="Your email address"
                    aria-label="Email address"
                    required
                    className="w-full h-12 px-4 bg-white text-[#17191B] text-sm placeholder:text-[#74787B] outline-none rounded-l-[4px]"
                    style={{
                      border: `1.5px solid ${focused ? '#739376' : '#E5E5E2'}`,
                      borderRight: 'none',
                      transition: 'border-color 0.2s ease',
                    }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="bg-[#739376] hover:bg-[#87A88A] text-[#0A1020] font-medium text-sm uppercase tracking-wider rounded-r-[4px] h-12 px-5 flex items-center gap-2 flex-shrink-0 transition-colors"
                >
                  Sign Up
                  <ArrowRight size={14} />
                </button>
                </div>
                <label className="mt-4 flex items-start gap-3 text-sm leading-relaxed text-[#E5E5E2]">
                  <input
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 h-5 w-5 flex-shrink-0 accent-[#739376]"
                  />
                  {CONSENT}
                </label>
                {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
              </form>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-3 text-emerald-400 font-medium"
              >
                <CheckCircle size={20} className="flex-shrink-0" />
                Check your inbox and press the button to confirm.
              </motion.div>
            )}

            <p className="mt-3 text-sm text-[#E5E5E2]/80">
              See our <Link href="/legal/privacy" className="underline">privacy notice</Link>.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
