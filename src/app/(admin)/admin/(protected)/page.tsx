import React from 'react'
import Link from 'next/link'
import { ShieldCheck, Bell, ArrowRight } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { loadNotices, NoticeList, type Notice } from '@/components/admin/NoticeList'
import { TodayPanel } from '@/components/admin/TodayPanel'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AdminDashboardPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'
  const db = ctx.status === 'authenticated' ? createSupabaseServiceClient() : null

  let productCount: number | null = null
  let brandCount: number | null = null
  let inquiryCount: number | null = null
  let auditCount: number | null = null
  let notices: Notice[] | null = null

  if (db) {
    const [p, b, i, a, n] = await Promise.all([
      db.from('products').select('id', { count: 'exact', head: true }),
      db.from('brands').select('id', { count: 'exact', head: true }),
      db.from('inquiries').select('id', { count: 'exact', head: true }),
      db.from('audit_logs').select('id', { count: 'exact', head: true }),
      loadNotices(db, 10),
    ])
    productCount = p.count
    brandCount = b.count
    inquiryCount = i.count
    auditCount = a.count
    notices = n
  }

  const statCards = [
    { label: 'Catalogue Products', value: productCount !== null ? String(productCount) : '—', href: '/admin/products' },
    { label: 'Active Brands', value: brandCount !== null ? String(brandCount) : '—', href: '/admin/brands' },
    { label: 'Customer Enquiries', value: inquiryCount !== null ? String(inquiryCount) : '—', href: '/admin/enquiries' },
    { label: 'Audit Events', value: auditCount !== null ? String(auditCount) : '—', href: '/admin/configuration/audit-logs' },
  ]

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-ink tracking-tight">Today</h1>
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

      {db && <TodayPanel db={db} />}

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

      <section className="rounded-lg bg-surface border border-line overflow-hidden" aria-labelledby="notices">
        <h2 id="notices" className="px-4 py-3 border-b border-line flex items-center gap-2 text-sm text-ink">
          <Bell size={15} className="text-brand" />
          Latest notices
          <Link href="/admin/notifications" className="ml-auto text-xs text-brand hover:underline">See all</Link>
        </h2>
        <NoticeList notices={notices} />
      </section>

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
      </div>
    </div>
  )
}
