'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Award, CreditCard, ExternalLink, XCircle } from 'lucide-react'

export function PeakClubManageClient({
  initialTier,
  initialSub,
  initialEvents,
  stripeConfigured,
}: {
  initialTier: 'free' | 'plus'
  initialSub: any | null
  initialEvents: any[]
  stripeConfigured: boolean
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirmCancel, setConfirmCancel] = useState(false)

  const runAction = async (payload: Record<string, unknown>) => {
    setBusy(true)
    setMessage(null)
    setError(null)
    try {
      const res = await fetch('/api/account/peak-club/subscription', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not update subscription.')
        return
      }
      if (data.url) {
        window.location.assign(data.url)
        return
      }
      setMessage(data.message || 'Subscription updated.')
      setConfirmCancel(false)
      router.refresh()
    } catch {
      setError('Network error while updating subscription.')
    } finally {
      setBusy(false)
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
          Subscription Management
        </p>
        <h1 className="text-2xl sm:text-3xl text-ink">
          Manage Peak Club Membership
        </h1>
      </div>

      {message && (
        <div className="p-3 border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 text-sm rounded-sm">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 border border-red-500/40 bg-red-500/10 text-red-700 text-sm rounded-sm">
          {error}
        </div>
      )}

      {!initialSub ? (
        <div className="bg-surface border border-line rounded-sm p-6 space-y-4">
          <div className="inline-flex items-center gap-2 text-sm text-brand">
            <Award size={15} />
            <span>Current Tier: Peak Club Free</span>
          </div>
          <p className="text-sm text-body">
            You do not have an active Peak Club Plus subscription. Your Peak Club Free digital garage,
            unlimited bike registrations, warranties, and service history remain active.
          </p>
          <Link
            href="/account/peak-club/upgrade"
            className="btn btn-primary"
          >
            <CreditCard size={14} />
            <span>View Peak Club Plus Plans (Staging Test)</span>
          </Link>
        </div>
      ) : (
        <div className="bg-surface border border-line rounded-sm p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-sm text-brand">
                {initialTier === 'plus' ? 'Peak Club Plus Active' : 'Peak Club Free (Subscription Inactive)'}
              </div>
              <h2 className="text-lg text-ink font-normal mt-1">
                {initialSub.membership_plans?.name ?? 'Peak Club Plus'}
              </h2>
              <p className="text-sm text-body mt-1">
                £{Number(initialSub.gross_amount_gbp).toFixed(2)} /{' '}
                {initialSub.billing_interval === 'year' ? 'year' : 'month'} · Status:{' '}
                <strong className="text-ink">{initialSub.status}</strong>
              </p>
            </div>
            {stripeConfigured && initialSub.stripe_customer_id && (
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction({ action: 'billing_portal' })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-line text-sm text-ink rounded-sm hover:border-brand"
              >
                <ExternalLink size={13} />
                <span>Stripe Billing Portal</span>
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-3 gap-3 text-sm">
            <div className="p-3 bg-surface border border-line rounded-sm">
              <span className="text-muted block">Current Period End</span>
              <span className="text-ink">
                {initialSub.current_period_end
                  ? new Date(initialSub.current_period_end).toLocaleDateString('en-GB')
                  : '—'}
              </span>
            </div>
            <div className="p-3 bg-surface border border-line rounded-sm">
              <span className="text-muted block">Auto-Renewal</span>
              <span className="text-ink">
                {initialSub.cancel_at_period_end ? 'Cancels at period end' : 'Enabled'}
              </span>
            </div>
            <div className="p-3 bg-surface border border-line rounded-sm">
              <span className="text-muted block">14-Day Cooling-Off Ends</span>
              <span className="text-ink">
                {initialSub.cooling_off_ends_at
                  ? new Date(initialSub.cooling_off_ends_at).toLocaleDateString('en-GB')
                  : '—'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2 border-t border-line">
            {initialSub.billing_interval === 'month' ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction({ action: 'change_plan', planSlug: 'peak_club_plus_annual' })}
                className="px-3.5 py-2 border border-brand/60 text-sm text-ink rounded-sm"
              >
                Switch to Annual (£79.00/yr)
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction({ action: 'change_plan', planSlug: 'peak_club_plus_monthly' })}
                className="px-3.5 py-2 border border-line text-sm text-body rounded-sm"
              >
                Switch to Monthly (£7.99/mo)
              </button>
            )}

            {initialSub.cancel_at_period_end ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction({ action: 'resume' })}
                className="px-3.5 py-2 bg-brand text-white text-sm font-semibold rounded-sm"
              >
                Resume Auto-Renewal
              </button>
            ) : !confirmCancel ? (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-red-500/40 text-red-700 text-sm rounded-sm"
              >
                <XCircle size={13} />
                <span>Cancel Membership</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction({ action: 'cancel_at_period_end' })}
                  className="px-3 py-2 bg-red-500/20 border border-red-500/50 text-red-700 text-sm rounded-sm"
                >
                  Confirm Cancel at Period End
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction({ action: 'cancel_immediately' })}
                  className="px-3 py-2 border border-red-500/40 text-red-700 text-sm rounded-sm"
                >
                  Cancel Immediately
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  className="px-2.5 py-2 text-sm text-body"
                >
                  Keep Membership
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subscription Event History */}
      <section className="bg-surface border border-line rounded-sm p-5 space-y-3">
        <h2 className="text-sm text-brand">
          Billing &amp; Subscription Event History
        </h2>
        {initialEvents.length === 0 ? (
          <p className="text-sm text-body">No subscription billing events recorded.</p>
        ) : (
          <div className="space-y-2">
            {initialEvents.map((ev) => (
              <div
                key={ev.id}
                className="text-sm border-b border-line pb-2 flex items-center justify-between gap-4"
              >
                <span className="text-ink">
                  {ev.event_type} {ev.new_status ? `→ ${ev.new_status}` : ''}
                </span>
                <span className="text-muted">
                  {ev.amount_gbp != null ? `£${Number(ev.amount_gbp).toFixed(2)} · ` : ''}
                  {new Date(ev.created_at).toLocaleString('en-GB')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
