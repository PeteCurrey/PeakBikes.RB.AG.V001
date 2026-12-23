import React from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Award,
  Bell,
  FileText,
  LifeBuoy,
  MapPin,
  Package,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { getCustomerDashboardSummary } from '@/lib/customer/orders'
import { ACTIVE_RETURN_STATUSES } from '@/lib/customer/services'
import { getPeakClubSummary, recordRetentionEvent } from '@/lib/customer/peak-club'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function formatStatusLabel(status: string): string {
  return status.replace(/_/g, ' ')
}

export default async function AccountOverviewPage() {
  const { customer } = await requireCustomerSession()
  const todayKey = new Date().toISOString().slice(0, 10)
  const [summary, peakClub] = await Promise.all([
    getCustomerDashboardSummary(customer.id),
    getPeakClubSummary(customer.id, customer.createdAt),
    recordRetentionEvent({
      customerId: customer.id,
      authUserId: customer.authUserId,
      email: customer.email,
      eventType: 'account_revisited',
      entityType: 'customer',
      entityId: customer.id,
      dedupeKey: `revisit-${todayKey}`,
      metadata: { surface: 'overview' },
    }),
  ])

  const db = createSupabaseServiceClient()
  let openReturns: any[] = []
  let openTickets: any[] = []
  let recentDocs: any[] = []
  let notifications: any[] = []

  if (db) {
    const [retRes, tickRes, docRes, notifRes] = await Promise.all([
      db
        .from('order_returns')
        .select('id, return_number, status, refund_amount_gbp, created_at')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false })
        .limit(5),
      db
        .from('support_tickets')
        .select('id, ticket_number, subject, status, updated_at')
        .eq('customer_id', customer.id)
        .in('status', ['open', 'in_progress', 'pending_customer'])
        .order('updated_at', { ascending: false })
        .limit(5),
      db
        .from('order_documents')
        .select('id, doc_type, file_name, title, created_at')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false })
        .limit(4),
      db
        .from('customer_notifications')
        .select('id, title, body, action_url, is_read, created_at')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false })
        .limit(5),
    ])

    openReturns = (retRes.data ?? []).filter((r: any) => ACTIVE_RETURN_STATUSES.has(r.status))
    openTickets = tickRes.data ?? []
    recentDocs = docRes.data ?? []
    notifications = notifRes.data ?? []
  }

  const displayName = customer.firstName || customer.email.split('@')[0]
  const profileIncomplete = !customer.firstName || !customer.lastName || !customer.phone
  const needsAddress = summary.addressCount === 0

  return (
    <div className="space-y-8">
      {/* Personalised Header */}
      <div className="border-b border-line pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-sm text-brand mb-2">
            Peak Bikes Rider Portal
          </p>
          <h1 className="text-2xl sm:text-3xl font-light text-ink tracking-tight">
            Welcome back, {displayName}
          </h1>
          <p className="text-sm text-body mt-1">
            Manage your Peak Bikes orders, returns, support conversations, and ownership documents.
          </p>
        </div>
        <Link
          href="/bikes"
          className="btn btn-secondary self-start"
        >
          <span>Explore Bikes</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      {/* Account Completion Prompts */}
      {(profileIncomplete || needsAddress) && (
        <div className="bg-surface border border-brand/35 rounded-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm text-brand">
              Complete Your Rider Profile
            </div>
            <p className="text-sm text-body">
              {profileIncomplete && needsAddress
                ? 'Add your contact details and default delivery address for faster checkout.'
                : profileIncomplete
                  ? 'Add your name and contact phone number to your profile.'
                  : 'Save a default delivery and billing address to speed up future orders.'}
            </p>
          </div>
          <Link
            href={profileIncomplete ? '/account/profile' : '/account/addresses'}
            className="btn btn-primary shrink-0"
          >
            <span>{profileIncomplete ? 'Update Profile' : 'Add Address'}</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      )}

      {/* Peak Club Free Integrated Membership Strip */}
      <div className="bg-surface border border-brand/35 rounded-sm p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-sm text-brand">
            <Award size={13} />
            <span>Peak Club Free · Active</span>
          </div>
          <div className="text-sm text-ink">
            {peakClub.bikesCount === 0
              ? 'Your Peak Club Free digital garage is ready — register your first bike anytime.'
              : `${peakClub.bikesCount} registered bike${peakClub.bikesCount === 1 ? '' : 's'} · ${peakClub.activeComponentsCount} components · ${peakClub.overdueMaintenanceCount > 0 ? `${peakClub.overdueMaintenanceCount} maintenance overdue` : `${peakClub.upcomingMaintenanceCount} upcoming maintenance`}`}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            href="/account/peak-club"
            className="btn btn-secondary"
          >
            <span>Peak Club Hub</span>
            <ArrowRight size={13} />
          </Link>
          <Link
            href="/account/bikes"
            className="btn btn-secondary"
          >
            <span>My Bikes</span>
          </Link>
        </div>
      </div>

      {/* Real Account Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-line rounded-sm p-5">
          <div className="flex items-center justify-between text-sm text-muted mb-3">
            <span>Total Orders</span>
            <Package size={15} className="text-brand" />
          </div>
          <div className="text-2xl font-normal text-ink">{summary.totalOrders}</div>
          <Link href="/account/orders" className="inline-flex items-center gap-1 text-sm text-brand hover:underline mt-2">
            <span>View orders</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="bg-surface border border-line rounded-sm p-5">
          <div className="flex items-center justify-between text-sm text-muted mb-3">
            <span>Open Returns</span>
            <RotateCcw size={15} className="text-brand" />
          </div>
          <div className="text-2xl font-normal text-ink">{openReturns.length}</div>
          <Link href="/account/returns" className="inline-flex items-center gap-1 text-sm text-brand hover:underline mt-2">
            <span>Returns & refunds</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="bg-surface border border-line rounded-sm p-5">
          <div className="flex items-center justify-between text-sm text-muted mb-3">
            <span>Open Support</span>
            <LifeBuoy size={15} className="text-brand" />
          </div>
          <div className="text-2xl font-normal text-ink">{openTickets.length}</div>
          <Link href="/account/support" className="inline-flex items-center gap-1 text-sm text-brand hover:underline mt-2">
            <span>Support Centre</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="bg-surface border border-line rounded-sm p-5">
          <div className="flex items-center justify-between text-sm text-muted mb-3">
            <span>Saved Addresses</span>
            <MapPin size={15} className="text-brand" />
          </div>
          <div className="text-2xl font-normal text-ink">{summary.addressCount}</div>
          <Link href="/account/addresses" className="inline-flex items-center gap-1 text-sm text-brand hover:underline mt-2">
            <span>Address book</span>
            <ArrowRight size={12} />
          </Link>
        </div>
      </div>

      {/* Recent Orders */}
      <section className="bg-surface border border-line rounded-sm">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between">
          <h2 className="text-sm text-ink">Recent Orders</h2>
          <Link href="/account/orders" className="text-sm text-brand hover:underline inline-flex items-center gap-1">
            <span>All Orders</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        {summary.recentOrders.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-sm bg-sunken border border-line mx-auto flex items-center justify-center text-muted">
              <Package size={20} />
            </div>
            <h3 className="text-base font-normal text-ink">No orders placed yet</h3>
            <p className="text-sm text-body max-w-md mx-auto">
              When you place an order with Peak Bikes, it will appear here with its status and any tracking details.
            </p>
            <Link
              href="/bikes"
              className="btn btn-secondary"
            >
              <span>Browse Bicycles</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {summary.recentOrders.map((order) => {
              const latestFulfilment = order.fulfilments[0]
              return (
                <div key={order.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-ink font-normal">{order.orderNumber}</span>
                      <span className="px-2 py-0.5 rounded-sm bg-sunken border border-line text-sm text-body">
                        {formatStatusLabel(order.status)}
                      </span>
                    </div>
                    <div className="text-sm text-muted">
                      {new Date(order.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      · {order.items.reduce((sum, i) => sum + i.qtyOrdered, 0)} item(s)
                      {latestFulfilment?.carrier ? ` · ${latestFulfilment.carrier}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-ink">£{order.totalGbp.toFixed(2)}</span>
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="h-8 px-3 rounded-sm border border-line text-sm text-body hover:text-ink hover:border-brand inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>View & Track</span>
                      <ArrowRight size={12} />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Activity Notifications & Recent Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface border border-line rounded-sm">
          <div className="px-6 py-4 border-b border-line flex items-center gap-2 text-sm text-ink">
            <Bell size={14} className="text-brand" />
            <h2>Account Notifications</h2>
          </div>
          {notifications.length === 0 ? (
            <div className="p-6 text-sm text-muted">
              No account notifications yet. Updates on returns, support replies, and documents will appear here.
            </div>
          ) : (
            <div className="divide-y divide-line">
              {notifications.map((n) => (
                <div key={n.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-sm text-ink">{n.title}</div>
                    <div className="text-sm text-body">{n.body}</div>
                  </div>
                  {n.action_url && (
                    <Link href={n.action_url} className="text-sm text-brand hover:underline shrink-0">
                      View
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-surface border border-line rounded-sm">
          <div className="px-6 py-4 border-b border-line flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-ink">
              <FileText size={14} className="text-brand" />
              <h2>Recent Documents</h2>
            </div>
            <Link href="/account/documents" className="text-sm text-brand hover:underline">
              Documents Centre
            </Link>
          </div>
          {recentDocs.length === 0 ? (
            <div className="p-6 text-sm text-muted">
              No invoices, receipts, or warranty certificates attached yet.
            </div>
          ) : (
            <div className="divide-y divide-line">
              {recentDocs.map((d) => (
                <div key={d.id} className="p-4 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <div className="text-ink">{d.title || d.file_name}</div>
                    <div className="text-muted text-sm">
                      {formatStatusLabel(d.doc_type)}
                    </div>
                  </div>
                  <Link href="/account/documents" className="text-brand hover:underline">
                    Open
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Account Security Notice */}
      <div className="bg-surface border border-line rounded-sm p-4 flex items-center justify-between gap-4 text-sm text-body">
        <div className="flex items-center gap-2.5">
          <ShieldCheck size={16} className="text-success shrink-0" />
          <span>
            Verified account: <span className="text-ink">{customer.email}</span> · Preferred units:{' '}
            <span className="text-ink">{customer.preferredUnits}</span>
          </span>
        </div>
        <Link href="/account/profile" className="text-brand hover:underline shrink-0">
          Manage Settings
        </Link>
      </div>
    </div>
  )
}
