'use client'

import React, { useState } from 'react'
import { Link } from '@/lib/next-link'
import { ArrowRight, CheckCircle2, MapPin, XCircle } from 'lucide-react'

interface PostcodeCheckerProps {
  compact?: boolean
  onVerifiedPostcode?: (postcode: string, zoneName: string) => void
}

export function PostcodeChecker({ compact = false, onVerifiedPostcode }: PostcodeCheckerProps) {
  const [postcode, setPostcode] = useState('')
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<{
    covered: boolean
    normalizedPostcode: string
    message: string
    area?: {
      zoneName: string
      postcodePrefix: string
      townsCovered: string | null
      travelSurchargeGbp: number
    } | null
  } | null>(null)

  const [enquiryEmail, setEnquiryEmail] = useState('')
  const [enquiryName, setEnquiryName] = useState('')
  const [enquirySubmitting, setEnquirySubmitting] = useState(false)
  const [enquirySuccess, setEnquirySuccess] = useState<string | null>(null)
  const [enquiryError, setEnquiryError] = useState<string | null>(null)

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!postcode.trim()) return
    setChecking(true)
    setEnquirySuccess(null)
    setEnquiryError(null)
    try {
      const res = await fetch(`/api/services/areas/check?postcode=${encodeURIComponent(postcode.trim())}`)
      const data = await res.json()
      setResult(data)
      if (data.covered && data.area && onVerifiedPostcode) {
        onVerifiedPostcode(data.normalizedPostcode, data.area.zoneName)
      }
    } finally {
      setChecking(false)
    }
  }

  const handleOutOfAreaSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!enquiryEmail.trim() || !result?.normalizedPostcode) return
    setEnquirySubmitting(true)
    setEnquiryError(null)
    try {
      const res = await fetch('/api/services/areas/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postcode: result.normalizedPostcode,
          email: enquiryEmail.trim(),
          name: enquiryName.trim() || null,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        setEnquiryError(data.error || 'Could not submit enquiry.')
      } else {
        setEnquirySuccess(data.message)
        setEnquiryEmail('')
        setEnquiryName('')
      }
    } catch {
      setEnquiryError('Network error submitting enquiry.')
    } finally {
      setEnquirySubmitting(false)
    }
  }

  return (
    <div className="rounded-[4px] border border-[#E5E5E2] bg-white p-6 sm:p-8">
      <form onSubmit={handleCheck} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#E65B27]" />
          <input
            type="text"
            value={postcode}
            onChange={(e) => setPostcode(e.target.value)}
            placeholder="Enter UK postcode (e.g. S41 7JD, DE4 3AB)"
            aria-label="Check mobile service postcode"
            className="w-full h-12 pl-10 pr-4 bg-[#F7F7F5] border border-[#E5E5E2] rounded-[4px] text-sm text-[#17191B] placeholder:text-[#74787B] focus:outline-none focus:border-[#E65B27]"
          />
        </div>
        <button
          type="submit"
          disabled={checking || !postcode.trim()}
          className="h-12 px-6 rounded-[4px] bg-[#17191B] text-white text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#E65B27] transition-colors disabled:opacity-50"
        >
          {checking ? 'Checking...' : 'Check Postcode'}
        </button>
      </form>

      {result && (
        <div
          className={`mt-5 rounded-[4px] border p-4 sm:p-5 ${
            result.covered
              ? 'border-emerald-300 bg-emerald-50'
              : 'border-amber-300 bg-amber-50'
          }`}
        >
          <div className="flex items-start gap-3">
            {result.covered ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            )}
            <div className="space-y-2 flex-1">
              <p className="text-sm font-medium text-[#17191B]">{result.message}</p>
              {result.covered && result.area?.townsCovered && (
                <p className="text-xs text-[#373B3E]">
                  Zone towns: {result.area.townsCovered}
                </p>
              )}

              {result.covered && !compact && (
                <div className="pt-2">
                  <Link
                    href={`/mobile-bike-shop/book?postcode=${encodeURIComponent(result.normalizedPostcode)}`}
                    className="inline-flex items-center gap-2 rounded-[4px] bg-[#E65B27] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#C94A1B] transition-colors"
                  >
                    Book Mobile Service for {result.normalizedPostcode}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}

              {!result.covered && (
                <div className="pt-3 space-y-3 border-t border-amber-200 mt-3">
                  <div className="flex flex-wrap gap-3">
                    <Link
                      href="/services/workshop-booking"
                      className="inline-flex items-center gap-2 rounded-[4px] border border-[#17191B] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#17191B] hover:border-[#E65B27] hover:text-[#E65B27] transition-colors"
                    >
                      Book Chesterfield Workshop Instead
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  {!compact && (
                    <form onSubmit={handleOutOfAreaSubmit} className="space-y-2.5 pt-2">
                      <p className="text-xs text-[#373B3E]">
                        Want us to cover {result.normalizedPostcode}? Leave your email to log an expansion request:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={enquiryName}
                          onChange={(e) => setEnquiryName(e.target.value)}
                          placeholder="Your name (optional)"
                          className="h-10 px-3 bg-white border border-[#E5E5E2] rounded-[4px] text-xs text-[#17191B] placeholder:text-[#74787B]"
                        />
                        <input
                          type="email"
                          required
                          value={enquiryEmail}
                          onChange={(e) => setEnquiryEmail(e.target.value)}
                          placeholder="Email address"
                          className="h-10 px-3 bg-white border border-[#E5E5E2] rounded-[4px] text-xs text-[#17191B] placeholder:text-[#74787B]"
                        />
                        <button
                          type="submit"
                          disabled={enquirySubmitting}
                          className="h-10 px-4 rounded-[4px] bg-[#17191B] text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#E65B27] transition-colors"
                        >
                          {enquirySubmitting ? 'Sending...' : 'Request Coverage'}
                        </button>
                      </div>
                      {enquirySuccess && <p className="text-xs font-medium text-emerald-700">{enquirySuccess}</p>}
                      {enquiryError && <p className="text-xs font-medium text-red-700">{enquiryError}</p>}
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
