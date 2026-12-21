import React from 'react'
import { notFound } from 'next/navigation'
import { findNavItemByPath } from '@/lib/admin/navigation'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { AdminIcon } from '@/components/admin/AdminIcon'

export const dynamic = 'force-dynamic'

const PHASE_NOTES: Record<string, string> = {
  COMMERCE: 'Scheduled for PROMPT 002 (Catalogue & Merchandising), PROMPT 003 (Inventory & Suppliers), and Phase 4 (Orders & Returns).',
  CUSTOMERS: 'Scheduled for Phase 5 (Customers CRM, Leads, Enquiries & Reviews).',
  WEBSITE: 'Scheduled for Phase 6 (CMS, Navigation, Homepage Lockups & Media Library).',
  GROWTH: 'Scheduled for Phase 6 (SEO Centre, Discounts, Promotions & Campaigns).',
  INTELLIGENCE: 'Scheduled for Phase 7 (Business Intelligence & Reports).',
  CONFIGURATION: 'Foundation settings & integrations; expanded across Phases 2–7.',
  OVERVIEW: 'Live operational activity and system notifications.',
}

export default async function AdminModuleCatchAllPage({
  params,
}: {
  params: Promise<{ slug: string[] }>
}) {
  const { slug } = await params
  const fullPath = `/admin/${slug.join('/')}`
  const match = findNavItemByPath(fullPath)

  if (!match) {
    notFound()
  }

  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (
    isConfigured &&
    (!ctx.profile || !hasPermission(ctx.profile.permissions, match.item.permission))
  ) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing required permission:{' '}
        <code className="text-rose-100">{match.item.permission}</code>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <AdminIcon name={match.item.icon} size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">{match.item.label}</h1>
          <p className="text-xs text-av-graphite">
            Section: {match.section} · Required Permission:{' '}
            <code className="text-av-mist">{match.item.permission ?? 'none'}</code>
          </p>
        </div>
      </div>

      <div className="p-5 rounded-lg bg-av-panel border border-pb-border space-y-3">
        <div className="inline-flex items-center px-2.5 py-1 rounded bg-av-raised border border-pb-border text-[11px] text-av-mist">
          Module Scaffolded (PROMPT 001 Shell) · Awaiting Domain Implementation
        </div>
        <p className="text-sm text-av-mist leading-relaxed">
          {PHASE_NOTES[match.section] ?? 'Queued for upcoming implementation phase.'}
        </p>
        <p className="text-xs text-av-graphite">
          No synthetic or placeholder records are displayed here. Once the corresponding phase
          migrations and domain handlers are deployed, this view will render live Peak Bikes data.
        </p>
      </div>
    </div>
  )
}
