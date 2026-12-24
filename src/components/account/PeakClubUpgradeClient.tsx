'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { annualSaving, type MembershipPlan } from '@/lib/customer/membership-plans'
import { ArrowLeft, CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react'

export function PeakClubUpgradeClient({
  plans,
  stripeConfigured,
  hasActiveSub,
}: {
  plans: MembershipPlan[]
  stripeConfigured: boolean
  hasActiveSub: boolean
}) {
  const [selectedSlug, setSelectedSlug] = useState<MembershipPlan['slug'] | undefined>(
    (plans.find((p) => p.billing_interval === 'year') ?? plans[0])?.slug
  )
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedPlan = plans.find((p) => p.slug === selectedSlug)
  const saving = annualSaving(plans)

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
      <div className="space-y-1 border-b border-line pb-5">
        <Link
          href="/account/peak-club"
          className="inline-flex items-center gap-1.5 text-sm text-body hover:text-ink"
        >
          <ArrowLeft size={14} />
          <span>Back to Peak Club</span>
        </Link>
        <p className="text-sm text-brand pt-1">
          Peak Club Plus · Staging Test Mode
        </p>
        <h1 className="text-2xl sm:text-3xl text-ink">
          Compare &amp; Select Billing Plan
        </h1>
      </div>

      {hasActiveSub && (
        <div className="p-4 border border-emerald-500/40 bg-emerald-500/10 rounded-sm flex items-center justify-between gap-4">
          <span className="text-sm text-emerald-700">
            You already have an active Peak Club Plus subscription.
          </span>
          <Link
            href="/account/peak-club/manage"
            className="px-3 py-1.5 bg-brand text-white text-sm font-semibold rounded-sm"
          >
            Manage Subscription
          </Link>
        </div>
      )}

      {!stripeConfigured && (
        <div className="p-4 border border-amber-500/40 bg-amber-500/10 text-amber-800 text-sm rounded-sm">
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
                    ? 'bg-surface border-brand'
                    : 'bg-surface border-line hover:border-body/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm text-brand">
                    {plan.billing_interval === 'year' ? saving ? `Annual (save £${saving.toFixed(2)})` : 'Annual' : 'Monthly'}
                  </span>
                  {active && <CheckCircle2 size={16} className="text-brand" />}
                </div>
                <div className="text-2xl font-normal text-ink mt-2">
                  £{Number(plan.price_gbp).toFixed(2)}
                  <span className="text-sm text-body">
                    {' '}
                    / {plan.billing_interval === 'year' ? 'year' : 'month'}
                  </span>
                </div>
                <p className="text-sm text-body mt-2">
                  {plan.billing_interval === 'year'
                    ? 'Billed annually. Auto-renews every 12 months unless cancelled.'
                    : 'Billed monthly. Auto-renews every month unless cancelled.'}
                </p>
              </button>
            )
          })}
        </div>

        {plans.length === 0 && (
          <p className="text-sm text-body">No Peak Club Plus plans are open to join at the moment.</p>
        )}

        {/* UK Pre-Contract Subscription Summary */}
        <div className="bg-surface border border-line rounded-sm p-5 space-y-3 text-sm text-body">
          <div className="flex items-center gap-2 text-ink">
            <ShieldCheck size={15} className="text-brand" />
            <span>Pre-Contract Subscription Summary (UK Consumer Terms)</span>
          </div>
          {selectedPlan && (
            <ul className="space-y-1.5 list-disc pl-4">
              <li>
                <strong>Selected Plan:</strong> {selectedPlan.name} at £
                {Number(selectedPlan.price_gbp).toFixed(2)} per{' '}
                {selectedPlan.billing_interval === 'year' ? 'year' : 'month'}.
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

          <label className="flex items-start gap-2.5 pt-2 text-ink cursor-pointer">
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
          <div className="p-3 border border-red-500/40 bg-red-500/10 text-red-700 text-sm rounded-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || hasActiveSub || !selectedPlan}
          className="btn btn-primary"
        >
          <CreditCard size={15} />
          <span>{loading ? 'Preparing Checkout...' : 'Continue to Stripe Test Checkout'}</span>
        </button>
      </form>
    </div>
  )
}
