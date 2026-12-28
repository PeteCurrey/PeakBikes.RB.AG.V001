"use client"

import React, { useState } from 'react'
import Link from 'next/link'
import { CheckCircle } from 'lucide-react'
import { Photo } from '@/components/ui/Photo'
import { MEDIA_REGISTRY } from '@/data/media'

const CONSENT =
  'Email me Peak Bikes news about bikes, parts and workshop offers. I can unsubscribe at any time.'

export default function NewsletterBanner() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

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

  const image = MEDIA_REGISTRY.heroTrailLine
  return (
    <section aria-label="Newsletter" className="relative overflow-hidden bg-night text-on-dark">
      <Photo src={image.src} alt="" width={image.width} height={image.height} sizes="100vw" className="absolute inset-0 h-full w-full object-cover object-right" />
      <div aria-hidden="true" className="absolute inset-0 bg-night/80 lg:bg-transparent lg:bg-gradient-to-r lg:from-night/95 lg:via-night/80 lg:to-night/60" />
      <div className="wrap relative grid gap-6 py-16 lg:grid-cols-2 lg:gap-16 lg:py-28">
        <div>
          <h2 className="title-section text-white">News from the shop and workshop</h2>
          <p className="mt-3 max-w-lg text-base text-on-dark">New bikes and parts, workshop offers and riding guides, by email.</p>
        </div>

        <div className="max-w-xl">
          {submitted ? (
            <p role="status" className="flex items-center gap-3 text-base font-medium text-sage">
              <CheckCircle size={20} className="flex-shrink-0" />
              Check your inbox and press the button to confirm.
            </p>
          ) : (
            <form onSubmit={handleSubmit}>
              <label htmlFor="newsletter-email" className="mb-1.5 block text-sm font-medium">Email address</label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id="newsletter-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 flex-1 rounded border border-line-strong bg-surface px-4 text-base text-ink focus:border-brand"
                />
                <button type="submit" disabled={busy} className="btn btn-primary h-12 px-7">Sign up</button>
              </div>
              <label className="mt-4 flex items-start gap-3 text-sm text-on-dark">
                <input
                  type="checkbox"
                  required
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-5 w-5 flex-shrink-0 accent-brand"
                />
                {CONSENT}
              </label>
              {error && <p role="alert" className="mt-3 text-sm text-white">{error}</p>}
            </form>
          )}
          <p className="mt-3 text-sm text-on-dark-soft">
            See our <Link href="/legal/privacy" className="underline">privacy notice</Link>.
          </p>
        </div>
      </div>
    </section>
  )
}
