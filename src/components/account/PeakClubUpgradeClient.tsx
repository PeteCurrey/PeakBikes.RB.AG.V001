'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react'

interface PlanRow {
  id: string
  slug: 'peak_club_plus_monthly' | 'peak_club_plus_annual'
  name: string
  billing_interval: 'month' | 'year'
  price_gbp: number
  vat_rate: number
}

export function PeakClubUpgradeClient({
  plans,
  stripeConfigured,
  hasActiveSub,
}: {
  plans: PlanRow[]
  stripeConfigured: boolean
  hasActiveSub: boolean
}) {
  const [selectedSlug, setSelectedSlug] = useState<'peak_club_plus_monthly' | 'peak_club_plus_annual'>(
    'peak_club_plus_annual'
  )
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedPlan = plans.find((p) => p.slug === selectedSlug) ?? plans[0]

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!acceptedTerms) {
      setError('Please confirm the subscription summary and renewal terms.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/account/peak-club/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planSlug: selectedSlug,
          acceptedPreContract: true,
          idempotencyKey: `${selectedSlug}-${Date.now()}`,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        setError(data.error || 'Unable to start Stripe test checkout.')
        return
      }
      if (data.url) {
        window.location.assign(data.url)
      }
    } catch {
      setError('Network error while contacting subscription checkout.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-1 border-b border-pb-border pb-5">
        <Link
          href="/account/peak-club"
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-av-mist hover:text-av-ivory"
        >
          <ArrowLeft size={14} />
          <span>Back to Peak Club</span>
        </Link>
        <p className="text-[11px] uppercase tracking-[0.18em] text-av-accent pt-1">
          Peak Club Plus · Staging Test Mode
        </p>
        <h1 className="font-display text-2xl sm:text-3xl text-av-ivory">
          Compare &amp; Select Billing Plan
        </h1>
      </div>

      {hasActiveSub && (
        <div className="p-4 border border-emerald-500/40 bg-emerald-500/10 rounded-sm flex items-center justify-between gap-4">
          <span className="text-xs text-emerald-200">
            You already have an active Peak Club Plus subscription.
          </span>
          <Link
            href="/account/peak-club/manage"
            className="px-3 py-1.5 bg-av-accent text-av-ink text-xs font-semibold uppercase tracking-[0.12em] rounded-sm"
          >
            Manage Subscription
          </Link>
        </div>
      )}

      {!stripeConfigured && (
        <div className="p-4 border border-amber-500/40 bg-amber-500/10 text-amber-200 text-xs rounded-sm">
          Staging Notice: Stripe test-mode credentials (<code>STRIPE_SECRET_KEY</code> /{' '}
          <code>stripe_price_id</code>) are not configured in this environment. Checkout will fail
          closed with HTTP 503 until test-mode Stripe keys are supplied.
        </div>
      )}

      <form onSubmit={handleCheckout} className="space-y-6">
        <div className="grid sm:grid-cols-2 gap-4">
          {plans.map((plan) => {
            const active = selectedSlug === plan.slug
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedSlug(plan.slug)}
                className={`text-left p-5 rounded-sm border transition-colors ${
                  active
                    ? 'bg-av-panel border-av-accent'
                    : 'bg-av-obsidian/60 border-pb-border hover:border-av-mist/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-[0.14em] text-av-accent">
                    {plan.billing_interval === 'year' ? 'Annual (Save £16.88)' : 'Monthly'}
                  </span>
                  {active && <CheckCircle2 size={16} className="text-av-accent" />}
                </div>
                <div className="text-2xl font-light text-av-ivory mt-2">
                  £{Number(plan.price_gbp).toFixed(2)}
                  <span className="text-xs text-av-mist">
                    {' '}
                    / {plan.billing_interval === 'year' ? 'year' : 'month'} (inc. VAT)
                  </span>
                </div>
                <p className="text-xs text-av-mist mt-2">
                  {plan.billing_interval === 'year'
                    ? 'Billed annually. Auto-renews every 12 months unless cancelled.'
                    : 'Billed monthly. Auto-renews every month unless cancelled.'}
                </p>
              </button>
            )
          })}
        </div>

        {/* UK Pre-Contract Subscription Summary */}
        <div className="bg-av-panel border border-pb-border rounded-sm p-5 space-y-3 text-xs text-av-mist">
          <div className="flex items-center gap-2 text-av-ivory uppercase tracking-[0.14em]">
            <ShieldCheck size={15} className="text-av-accent" />
            <span>Pre-Contract Subscription Summary (UK Consumer Terms)</span>
          </div>
          {selectedPlan && (
            <ul className="space-y-1.5 list-disc pl-4">
              <li>
                <strong>Selected Plan:</strong> {selectedPlan.name} at £
                {Number(selectedPlan.price_gbp).toFixed(2)} per{' '}
                {selectedPlan.billing_interval === 'year' ? 'year' : 'month'} (inclusive of 20% UK VAT).
              </li>
              <li>
                <strong>Auto-Renewal:</strong> Recurs automatically unless cancelled online before the next billing date.
              </li>
              <li>
                <strong>14-Day Cooling-Off Right:</strong> Cancel within 14 days of initial sign-up or annual renewal for a statutory refund/pro-rata adjustment.
              </li>
              <li>
                <strong>Easy Online Cancellation:</strong> Cancel anytime from <code>/account/peak-club/manage</code> — your Peak Club Free garage and bike ownership records always remain accessible.
              </li>
            </ul>
          )}

          <label className="flex items-start gap-2.5 pt-2 text-av-ivory cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I have reviewed the recurring price, billing interval, auto-renewal, and cancellation terms above.
            </span>
          </label>
        </div>

        {error && (
          <div className="p-3 border border-red-500/40 bg-red-500/10 text-red-200 text-xs rounded-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || hasActiveSub}
          className="inline-flex items-center gap-2 px-5 py-3 bg-av-accent text-av-ink text-xs font-semibold uppercase tracking-[0.14em] rounded-sm disabled:opacity-50"
        >
          <CreditCard size={15} />
          <span>{loading ? 'Preparing Checkout...' : 'Continue to Stripe Test Checkout'}</span>
        </button>
      </form>
    </div>
  )
}
