import React from 'react'
import Link from 'next/link'
import { ShieldCheck, Database, Layers, ArrowRight } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AdminDashboardPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'
  const db = isConfigured ? createSupabaseServiceClient() : null

  let productCount: number | null = null
  let brandCount: number | null = null
  let inquiryCount: number | null = null
  let auditCount: number | null = null

  if (db) {
    const [p, b, i, a] = await Promise.all([
      db.from('products').select('id', { count: 'exact', head: true }),
      db.from('brands').select('id', { count: 'exact', head: true }),
      db.from('inquiries').select('id', { count: 'exact', head: true }),
      db.from('audit_logs').select('id', { count: 'exact', head: true }),
    ])
    productCount = p.count ?? 0
    brandCount = b.count ?? 0
    inquiryCount = i.count ?? 0
    auditCount = a.count ?? 0
  }

  const statCards = [
    { label: 'Catalogue Products', value: productCount !== null ? String(productCount) : '—', href: '/admin/products' },
    { label: 'Active Brands', value: brandCount !== null ? String(brandCount) : '—', href: '/admin/brands' },
    { label: 'Customer Enquiries', value: inquiryCount !== null ? String(inquiryCount) : '—', href: '/admin/enquiries' },
    { label: 'Audit Events', value: auditCount !== null ? String(auditCount) : '—', href: '/admin/configuration/audit-logs' },
  ]

  const readinessRows = [
    {
      module: 'Admin Shell, Route Group Separation & Global Search',
      state: 'Completed & Verified',
      tone: 'text-pb-success bg-pb-success/10 border-pb-success/30',
      detail: 'Dedicated (admin) shell separated from (storefront); ⌘K global search.',
    },
    {
      module: 'Server-Side RBAC, TOTP MFA (aal2) & Immutable Audit Logs',
      state: isConfigured ? 'Active (Supabase Connected)' : 'Implemented — Awaiting Supabase Config',
      tone: isConfigured
        ? 'text-pb-success bg-pb-success/10 border-pb-success/30'
        : 'text-amber-300 bg-amber-500/10 border-amber-500/30',
      detail: '8 roles, 31 granular permissions, mandatory aal2 for 4 privileged roles, SQL migrations staged.',
    },
    {
      module: 'Product Catalogue, Cycling Attributes & Merchandising (PROMPT 002)',
      state: 'Outstanding (Next Phase)',
      tone: 'text-av-mist bg-av-raised border-pb-border',
      detail: 'Schema & roadmap approved; awaiting PROMPT 002 implementation.',
    },
    {
      module: 'Inventory Ledger, Stocktakes & Suppliers (PROMPT 003)',
      state: 'Outstanding (Phase 3)',
      tone: 'text-av-mist bg-av-raised border-pb-border',
      detail: 'Multi-location stock ledger & purchase orders queued after PROMPT 002.',
    },
    {
      module: 'Payments (Stripe), Email (Resend) & Couriers',
      state: 'Requires External Credentials',
      tone: 'text-av-graphite bg-av-panel border-pb-border',
      detail: 'Tracked in docs/archive/PEAK_BIKES_INTEGRATION_REGISTER.md for Phase 4.',
    },
  ]

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Executive Overview</h1>
          <p className="text-xs text-av-graphite mt-0.5">
            Peak Bikes Commerce Operations · Live system state (no synthetic metrics)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/configuration/users"
            className="px-3 py-1.5 rounded bg-av-panel border border-pb-border text-xs text-av-mist hover:text-av-ivory hover:border-av-accent/40 transition-colors"
          >
            Roles & Permissions
          </Link>
          <Link
            href="/admin/configuration/audit-logs"
            className="px-3 py-1.5 rounded bg-av-panel border border-pb-border text-xs text-av-mist hover:text-av-ivory hover:border-av-accent/40 transition-colors"
          >
            Audit Logs
          </Link>
        </div>
      </div>

      {/* Live Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="p-4 rounded-lg bg-av-panel border border-pb-border hover:border-av-accent/40 transition-colors"
          >
            <div className="text-xs text-av-graphite">{card.label}</div>
            <div className="text-2xl text-av-ivory mt-1.5 font-light">{card.value}</div>
            <div className="text-[11px] text-av-accent mt-2 inline-flex items-center gap-1">
              <span>{isConfigured ? 'Open module' : 'Awaiting Supabase'}</span>
              <ArrowRight size={11} />
            </div>
          </Link>
        ))}
      </div>

      {/* Platform Implementation & Readiness Matrix */}
      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        <div className="px-4 py-3 border-b border-pb-border flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-av-ivory">
            <Layers size={15} className="text-av-accent" />
            <span>Platform Implementation Status</span>
          </div>
          <span className="text-[11px] text-av-graphite">PROMPT 001 Foundation</span>
        </div>
        <div className="divide-y divide-pb-border/60">
          {readinessRows.map((row) => (
            <div
              key={row.module}
              className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <div className="text-sm text-av-ivory">{row.module}</div>
                <div className="text-xs text-av-graphite mt-0.5">{row.detail}</div>
              </div>
              <span
                className={`shrink-0 w-fit px-2.5 py-1 rounded border text-[11px] ${row.tone}`}
              >
                {row.state}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Security & DB Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg bg-av-panel border border-pb-border space-y-2">
          <div className="flex items-center gap-2 text-sm text-av-ivory">
            <ShieldCheck size={15} className="text-pb-success" />
            <span>MFA & Access Policy</span>
          </div>
          <p className="text-xs text-av-mist leading-relaxed">
            TOTP MFA (<code className="text-av-ivory">aal2</code>) is mandatory for Owner, Store
            Manager, Inventory Manager, and Order Fulfilment Staff. Enforced in{' '}
            <code className="text-av-ivory">requireAdminSession()</code> and Postgres RLS.
          </p>
        </div>

        <div className="p-4 rounded-lg bg-av-panel border border-pb-border space-y-2">
          <div className="flex items-center gap-2 text-sm text-av-ivory">
            <Database size={15} className="text-av-accent" />
            <span>Migration Sequence</span>
          </div>
          <p className="text-xs text-av-mist leading-relaxed">
            Review <code className="text-av-ivory">supabase/migrations/README.md</code> before
            applying <code className="text-av-ivory">0001_admin_rbac_mfa_audit.sql</code> and{' '}
            <code className="text-av-ivory">0002_seed_roles_permissions.sql</code> to your live
            Supabase project.
          </p>
        </div>
      </div>
    </div>
  )
}
