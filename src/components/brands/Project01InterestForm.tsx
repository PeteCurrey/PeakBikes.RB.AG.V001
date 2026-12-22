'use client'

import React, { useState } from 'react'
import { CheckCircle2, AlertCircle, Send } from 'lucide-react'
import { trackBrandEvent } from '@/lib/analytics/brand-events'
import { useCookieConsent } from '@/context/CookieConsentContext'

export function Project01InterestForm({ brandSlug = 'alkota' }: { brandSlug?: string }) {
  const { consent } = useCookieConsent()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [ridingStyle, setRidingStyle] = useState('All-Mountain / Enduro')
  const [notes, setNotes] = useState('')
  const [privacyConsent, setPrivacyConsent] = useState(false)
  const [marketingConsent, setMarketingConsent] = useState(false)
  const [honeypot, setHoneypot] = useState('')

  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!privacyConsent) {
      setStatus('error')
      setErrorMsg('Please confirm the privacy notice before submitting your interest.')
      return
    }
    setStatus('submitting')
    setErrorMsg('')

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: 'ALKOTA Project 01 — Pre-Production Interest Registration',
          message: `Riding focus: ${ridingStyle}. Marketing updates opted-in: ${
            marketingConsent ? 'Yes' : 'No'
          }. Notes: ${notes.trim() || 'None provided.'}`,
          source: 'brand_alkota_project01',
          sourceBrand: brandSlug,
          project: 'project-01',
          sourcePage: '/brands/alkota/project-01',
          enquiryType: 'custom_build',
          marketingConsent,
          website_hp: honeypot,
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Could not submit your interest right now.')
      }
      setStatus('success')
      trackBrandEvent(
        'project01_interest_submit',
        { brand: brandSlug, project: 'project-01' },
        { consentGranted: consent.analytics ?? true }
      )
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Submission failed.')
    }
  }

  if (status === 'success') {
    return (
      <div className="p-6 rounded-[4px] bg-emerald-50 border border-emerald-300 text-emerald-900 space-y-2">
        <div className="flex items-center gap-2 font-semibold text-base">
          <CheckCircle2 size={18} className="text-emerald-700" />
          Interest Registered
        </div>
        <p className="text-sm leading-relaxed">
          Thank you. Your Project 01 development enquiry has been recorded by the Peak Bikes team. We will only contact you in line with your stated preferences.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Honeypot field */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="p01-name" className="block text-xs font-semibold uppercase tracking-wider text-[#373B3E] mb-1">
            Full Name *
          </label>
          <input
            id="p01-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-sm text-[#17191B] focus:outline-none focus:border-[#E65B27]"
          />
        </div>
        <div>
          <label htmlFor="p01-email" className="block text-xs font-semibold uppercase tracking-wider text-[#373B3E] mb-1">
            Email Address *
          </label>
          <input
            id="p01-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-sm text-[#17191B] focus:outline-none focus:border-[#E65B27]"
          />
        </div>
      </div>

      <div>
        <label htmlFor="p01-riding" className="block text-xs font-semibold uppercase tracking-wider text-[#373B3E] mb-1">
          Primary Riding Focus
        </label>
        <select
          id="p01-riding"
          value={ridingStyle}
          onChange={(e) => setRidingStyle(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-sm text-[#17191B] focus:outline-none focus:border-[#E65B27]"
        >
          <option value="All-Mountain / Enduro">All-Mountain / Enduro</option>
          <option value="Alpine & Technical Trail">Alpine &amp; Technical Trail</option>
          <option value="Engineering & Geometry Updates">Engineering &amp; Geometry Updates</option>
        </select>
      </div>

      <div>
        <label htmlFor="p01-notes" className="block text-xs font-semibold uppercase tracking-wider text-[#373B3E] mb-1">
          Questions or Frame Size Interest (Optional)
        </label>
        <textarea
          id="p01-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ask about R00 geometry, frame sizing, or development milestones..."
          className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-sm text-[#17191B] focus:outline-none focus:border-[#E65B27]"
        />
      </div>

      <div className="space-y-2 pt-1">
        <label className="flex items-start gap-2.5 text-xs text-[#373B3E] cursor-pointer">
          <input
            type="checkbox"
            checked={privacyConsent}
            onChange={(e) => setPrivacyConsent(e.target.checked)}
            required
            className="mt-0.5 accent-[#E65B27]"
          />
          <span>
            I agree to Peak Bikes processing this enquiry in accordance with the UK GDPR Privacy Notice. *
          </span>
        </label>

        <label className="flex items-start gap-2.5 text-xs text-[#373B3E] cursor-pointer">
          <input
            type="checkbox"
            checked={marketingConsent}
            onChange={(e) => setMarketingConsent(e.target.checked)}
            className="mt-0.5 accent-[#E65B27]"
          />
          <span>
            Keep me informed of ALKOTA Project 01 engineering milestones and development updates (optional).
          </span>
        </label>
      </div>

      {status === 'error' && (
        <div className="p-3 rounded-[4px] bg-red-50 border border-red-300 text-xs text-red-800 flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="inline-flex items-center gap-2 rounded-[4px] bg-[#E65B27] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#C94A1B] transition-colors disabled:opacity-50"
      >
        <Send size={14} />
        {status === 'submitting' ? 'Submitting...' : 'Register Interest'}
      </button>
    </form>
  )
}
