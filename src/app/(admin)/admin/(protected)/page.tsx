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
      tone: 'text-success bg-success/10 border-success/30',
      detail: 'Dedicated (admin) shell separated from (storefront); ⌘K global search.',
    },
    {
      module: 'Server-Side RBAC, TOTP MFA (aal2) & Immutable Audit Logs',
      state: isConfigured ? 'Active (Supabase Connected)' : 'Implemented — Awaiting Supabase Config',
      tone: isConfigured
        ? 'text-success bg-success/10 border-success/30'
        : 'text-amber-800 bg-amber-500/10 border-amber-500/30',
      detail: '8 roles, 31 granular permissions, mandatory aal2 for 4 privileged roles, SQL migrations staged.',
    },
    {
      module: 'Product Catalogue, Cycling Attributes & Merchandising (PROMPT 002)',
      state: 'Outstanding (Next Phase)',
      tone: 'text-body bg-sunken border-line',
      detail: 'Schema & roadmap approved; awaiting PROMPT 002 implementation.',
    },
    {
      module: 'Inventory Ledger, Stocktakes & Suppliers (PROMPT 003)',
      state: 'Outstanding (Phase 3)',
      tone: 'text-body bg-sunken border-line',
      detail: 'Multi-location stock ledger & purchase orders queued after PROMPT 002.',
    },
    {
      module: 'Payments (Stripe), Email (Resend) & Couriers',
      state: 'Requires External Credentials',
      tone: 'text-muted bg-surface border-line',
      detail: 'Tracked in docs/archive/PEAK_BIKES_INTEGRATION_REGISTER.md for Phase 4.',
    },
  ]

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-ink tracking-tight">Executive Overview</h1>
          <p className="text-xs text-muted mt-0.5">
            Peak Bikes Commerce Operations · Live system state (no synthetic metrics)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/configuration/users"
            className="px-3 py-1.5 rounded bg-surface border border-line text-xs text-body hover:text-ink hover:border-brand/40 transition-colors"
          >
            Roles & Permissions
          </Link>
          <Link
            href="/admin/configuration/audit-logs"
            className="px-3 py-1.5 rounded bg-surface border border-line text-xs text-body hover:text-ink hover:border-brand/40 transition-colors"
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
            className="p-4 rounded-lg bg-surface border border-line hover:border-brand/40 transition-colors"
          >
            <div className="text-xs text-muted">{card.label}</div>
            <div className="text-2xl text-ink mt-1.5 font-normal">{card.value}</div>
            <div className="text-xs text-brand mt-2 inline-flex items-center gap-1">
              <span>{isConfigured ? 'Open module' : 'Awaiting Supabase'}</span>
              <ArrowRight size={11} />
            </div>
          </Link>
        ))}
      </div>

      {/* Platform Implementation & Readiness Matrix */}
      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-ink">
            <Layers size={15} className="text-brand" />
            <span>Platform Implementation Status</span>
          </div>
          <span className="text-xs text-muted">PROMPT 001 Foundation</span>
        </div>
        <div className="divide-y divide-line">
          {readinessRows.map((row) => (
            <div
              key={row.module}
              className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <div className="text-sm text-ink">{row.module}</div>
                <div className="text-xs text-muted mt-0.5">{row.detail}</div>
              </div>
              <span
                className={`shrink-0 w-fit px-2.5 py-1 rounded border text-xs ${row.tone}`}
              >
                {row.state}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Security & DB Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg bg-surface border border-line space-y-2">
          <div className="flex items-center gap-2 text-sm text-ink">
            <ShieldCheck size={15} className="text-success" />
            <span>MFA & Access Policy</span>
          </div>
          <p className="text-xs text-body leading-relaxed">
            TOTP MFA (<code className="text-ink">aal2</code>) is mandatory for Owner, Store
            Manager, Inventory Manager, and Order Fulfilment Staff. Enforced in{' '}
            <code className="text-ink">requireAdminSession()</code> and Postgres RLS.
          </p>
        </div>

        <div className="p-4 rounded-lg bg-surface border border-line space-y-2">
          <div className="flex items-center gap-2 text-sm text-ink">
            <Database size={15} className="text-brand" />
            <span>Migration Sequence</span>
          </div>
          <p className="text-xs text-body leading-relaxed">
            Review <code className="text-ink">supabase/migrations/README.md</code> before
            applying <code className="text-ink">0001_admin_rbac_mfa_audit.sql</code> and{' '}
            <code className="text-ink">0002_seed_roles_permissions.sql</code> to your live
            Supabase project.
          </p>
        </div>
      </div>
    </div>
  )
}
