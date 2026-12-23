'use client'

import React from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Award,
  Bike,
  CheckCircle2,
  FileText,
  LifeBuoy,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react'
import type { PeakClubSummary } from '@/lib/customer/peak-club'

const FREE_BENEFITS = [
  'Unlimited bike registrations across MTB, Road, Gravel, e-MTB, Hybrid & BMX',
  'Digital bike ownership records with frame serial numbers',
  'Full component & upgrade replacement history',
  'Warranty records and private proof-of-purchase documents',
  'Workshop and home service history with receipt storage',
  'Bike maintenance schedule & overdue task reminders',
  'Order history, delivery tracking, returns & UK support centre',
]

export interface PeakClubBenefitItem {
  key: string
  title: string
  description: string
  status: 'Active' | 'Not Included' | 'Temporarily Unavailable' | 'Planned'
}

export interface PeakClubBenefitOverview {
  tier: 'free' | 'plus'
  totalSavedGbp: number
  totalDiscountSavedGbp: number
  totalShippingSavedGbp: number
  benefits: PeakClubBenefitItem[]
}

const PLUS_PLANNED_BENEFITS = [
  {
    title: 'Member Product Pricing',
    desc: 'Exclusive member pricing on eligible parts, consumables, and accessories.',
  },
  {
    title: 'Enhanced Delivery',
    desc: 'Reduced free UK delivery threshold on eligible orders, excluding specialist bike freight.',
  },
  {
    title: 'Priority Support',
    desc: 'Priority support queue routing and dedicated response targets.',
  },
]

function benefitBadgeClass(status: PeakClubBenefitItem['status']): string {
  switch (status) {
    case 'Active':
      return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700'
    case 'Temporarily Unavailable':
      return 'border-amber-500/40 bg-amber-500/10 text-amber-800'
    case 'Not Included':
      return 'border-line bg-surface text-body'
    default:
      return 'border-line text-muted'
  }
}

export function PeakClubClient({
  summary,
  benefitOverview,
}: {
  summary: PeakClubSummary
  benefitOverview?: PeakClubBenefitOverview
}) {
  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-surface border border-brand/40 rounded-sm p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-sm bg-brand/15 border border-brand/40 text-sm text-brand">
            <Award size={13} />
            <span>{summary.tierLabel} · Active</span>
          </div>
          <h1 className="text-2xl sm:text-3xl text-ink tracking-tight">
            Peak Club Membership
          </h1>
          <p className="text-sm text-body max-w-2xl">
            Every Peak Bikes rider automatically receives Peak Club Free — giving you a permanent,
            unlimited digital garage, service ledger, and direct UK support.
          </p>
          <p className="text-sm text-muted">
            Member since {new Date(summary.memberSince).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            href="/account/bikes"
            className="btn btn-primary"
          >
            <Bike size={15} />
            <span>Open My Bikes</span>
          </Link>
          <Link
            href="/account/support"
            className="btn btn-secondary"
          >
            <LifeBuoy size={15} className="text-brand" />
            <span>Support Centre</span>
          </Link>
        </div>
      </div>

      {/* Ownership Garage Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-line rounded-sm p-4">
          <div className="text-sm text-muted">Registered Bikes</div>
          <div className="text-2xl font-normal text-ink mt-1">{summary.bikesCount}</div>
          <div className="text-sm text-body mt-1">{summary.verifiedBikesCount} verified</div>
        </div>
        <div className="bg-surface border border-line rounded-sm p-4">
          <div className="text-sm text-muted">Active Components</div>
          <div className="text-2xl font-normal text-ink mt-1">{summary.activeComponentsCount}</div>
          <div className="text-sm text-body mt-1">{summary.warrantiesCount} warranty records</div>
        </div>
        <div className="bg-surface border border-line rounded-sm p-4">
          <div className="text-sm text-muted">Service &amp; Maintenance</div>
          <div className="text-2xl font-normal text-ink mt-1">{summary.servicesCount}</div>
          <div className="text-sm text-body mt-1">
            {summary.overdueMaintenanceCount > 0
              ? `${summary.overdueMaintenanceCount} overdue`
              : `${summary.upcomingMaintenanceCount} upcoming`}
          </div>
        </div>
        <div className="bg-surface border border-line rounded-sm p-4">
          <div className="text-sm text-muted">Orders &amp; Documents</div>
          <div className="text-2xl font-normal text-ink mt-1">{summary.ordersCount}</div>
          <div className="text-sm text-body mt-1">{summary.documentsCount} stored documents</div>
        </div>
      </div>

      {/* Contextual Next Actions + Included Free Benefits */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-surface border border-line rounded-sm p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm text-brand">
            <Wrench size={15} />
            <h2>Recommended Ownership Actions</h2>
          </div>
          <div className="space-y-3">
            {summary.nextActions.map((act) => (
              <div
                key={act.id}
                className="p-4 bg-surface border border-line rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-sm text-ink font-medium">{act.title}</div>
                  <p className="text-sm text-body">{act.description}</p>
                </div>
                <Link
                  href={act.href}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-brand/60 text-ink text-sm rounded-sm hover:bg-brand hover:text-white transition-colors shrink-0"
                >
                  <span>{act.cta}</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-surface border border-line rounded-sm p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm text-brand">
            <ShieldCheck size={15} />
            <h2>Included in Peak Club Free</h2>
          </div>
          <ul className="space-y-2.5">
            {FREE_BENEFITS.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-body">
                <CheckCircle2 size={15} className="text-emerald-700 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="pt-3 border-t border-line flex flex-wrap gap-3 text-sm">
            <Link href="/account/documents" className="inline-flex items-center gap-1 text-brand hover:underline">
              <FileText size={13} />
              <span>View Documents Vault</span>
            </Link>
            <Link href="/bikes" className="inline-flex items-center gap-1 text-body hover:text-ink">
              <span>Browse Peak Bikes Catalogue</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </section>
      </div>

      {/* Peak Club Free vs Peak Club Plus Benefit Status */}
      <section className="bg-surface border border-line rounded-sm p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-brand" />
            <h2 className="text-sm text-ink">
              Peak Club Plus — Commercial Benefits
            </h2>
          </div>
          <span className="px-2.5 py-1 text-sm border border-line text-body rounded-sm">
            {benefitOverview?.tier === 'plus' ? 'Plus Active' : 'Free Tier · Plus Preview'}
          </span>
        </div>
        <p className="text-sm text-body">
          Your Peak Club Free garage, unlimited bike registrations, warranties, service history, and
          standard support always remain free. Peak Club Plus adds commercial benefits when active:
        </p>
        {benefitOverview && benefitOverview.totalSavedGbp > 0 && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-sm text-sm text-emerald-700 flex flex-wrap gap-4">
            <span>Total member savings: <strong>£{benefitOverview.totalSavedGbp.toFixed(2)}</strong></span>
            <span>Product pricing saved: £{benefitOverview.totalDiscountSavedGbp.toFixed(2)}</span>
            <span>Delivery saved: £{benefitOverview.totalShippingSavedGbp.toFixed(2)}</span>
          </div>
        )}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(benefitOverview?.benefits ??
            PLUS_PLANNED_BENEFITS.map((b) => ({
              key: b.title,
              title: b.title,
              description: b.desc,
              status: 'Planned' as const,
            }))
          ).map((b) => (
            <div key={b.key} className="p-4 bg-surface border border-line rounded-sm space-y-2 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold text-brand">
                    {b.title}
                  </div>
                </div>
                <p className="text-sm text-body">{b.description}</p>
              </div>
              <div className="pt-2">
                <span className={`inline-block px-2 py-0.5 text-sm border rounded-sm ${benefitBadgeClass(b.status)}`}>
                  {b.status}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="pt-2 flex flex-wrap gap-3">
          <Link
            href="/account/peak-club/manage"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-line text-sm text-ink rounded-sm hover:border-brand"
          >
            <span>Manage Membership</span>
          </Link>
        </div>
      </section>
    </div>
  )
}
