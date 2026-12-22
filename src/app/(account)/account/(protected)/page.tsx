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
      <div className="border-b border-pb-border pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-av-accent mb-2">
            Peak Bikes Rider Portal
          </p>
          <h1 className="text-2xl sm:text-3xl font-light text-av-ivory tracking-tight">
            Welcome back, {displayName}
          </h1>
          <p className="text-sm text-av-mist mt-1">
            Manage your Peak Bikes orders, returns, support conversations, and ownership documents.
          </p>
        </div>
        <Link
          href="/bikes"
          className="inline-flex items-center gap-2 h-10 px-4 rounded-sm border border-av-accent/60 bg-av-accent/10 text-xs uppercase tracking-[0.12em] text-av-ivory hover:bg-av-accent hover:text-av-canvas transition-colors self-start sm:self-auto"
        >
          <span>Explore Bikes</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      {/* Account Completion Prompts */}
      {(profileIncomplete || needsAddress) && (
        <div className="bg-av-panel border border-av-accent/35 rounded-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs uppercase tracking-[0.14em] text-av-accent">
              Complete Your Rider Profile
            </div>
            <p className="text-sm text-av-mist">
              {profileIncomplete && needsAddress
                ? 'Add your contact details and default delivery address for faster checkout.'
                : profileIncomplete
                  ? 'Add your name and contact phone number to your profile.'
                  : 'Save a default delivery and billing address to speed up future orders.'}
            </p>
          </div>
          <Link
            href={profileIncomplete ? '/account/profile' : '/account/addresses'}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-sm bg-av-accent text-av-canvas text-xs uppercase tracking-[0.12em] shrink-0"
          >
            <span>{profileIncomplete ? 'Update Profile' : 'Add Address'}</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      )}

      {/* Peak Club Free Integrated Membership Strip */}
      <div className="bg-av-panel border border-av-accent/35 rounded-sm p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-av-accent">
            <Award size={13} />
            <span>Peak Club Free · Active</span>
          </div>
          <div className="text-sm text-av-ivory">
            {peakClub.bikesCount === 0
              ? 'Your Peak Club Free digital garage is ready — register your first bike anytime.'
              : `${peakClub.bikesCount} registered bike${peakClub.bikesCount === 1 ? '' : 's'} · ${peakClub.activeComponentsCount} components · ${peakClub.overdueMaintenanceCount > 0 ? `${peakClub.overdueMaintenanceCount} maintenance overdue` : `${peakClub.upcomingMaintenanceCount} upcoming maintenance`}`}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            href="/account/peak-club"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-sm border border-av-accent/60 text-xs uppercase tracking-[0.12em] text-av-ivory hover:bg-av-accent hover:text-av-canvas transition-colors"
          >
            <span>Peak Club Hub</span>
            <ArrowRight size={13} />
          </Link>
          <Link
            href="/account/bikes"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-sm border border-pb-border text-xs uppercase tracking-[0.12em] text-av-mist hover:text-av-ivory transition-colors"
          >
            <span>My Bikes</span>
          </Link>
        </div>
      </div>

      {/* Real Account Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-av-panel border border-pb-border rounded-sm p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-av-graphite mb-3">
            <span>Total Orders</span>
            <Package size={15} className="text-av-accent" />
          </div>
          <div className="text-2xl font-light text-av-ivory">{summary.totalOrders}</div>
          <Link href="/account/orders" className="inline-flex items-center gap-1 text-xs text-av-accent hover:underline mt-2">
            <span>View orders</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="bg-av-panel border border-pb-border rounded-sm p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-av-graphite mb-3">
            <span>Open Returns</span>
            <RotateCcw size={15} className="text-av-accent" />
          </div>
          <div className="text-2xl font-light text-av-ivory">{openReturns.length}</div>
          <Link href="/account/returns" className="inline-flex items-center gap-1 text-xs text-av-accent hover:underline mt-2">
            <span>Returns & refunds</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="bg-av-panel border border-pb-border rounded-sm p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-av-graphite mb-3">
            <span>Open Support</span>
            <LifeBuoy size={15} className="text-av-accent" />
          </div>
          <div className="text-2xl font-light text-av-ivory">{openTickets.length}</div>
          <Link href="/account/support" className="inline-flex items-center gap-1 text-xs text-av-accent hover:underline mt-2">
            <span>Support Centre</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="bg-av-panel border border-pb-border rounded-sm p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-av-graphite mb-3">
            <span>Saved Addresses</span>
            <MapPin size={15} className="text-av-accent" />
          </div>
          <div className="text-2xl font-light text-av-ivory">{summary.addressCount}</div>
          <Link href="/account/addresses" className="inline-flex items-center gap-1 text-xs text-av-accent hover:underline mt-2">
            <span>Address book</span>
            <ArrowRight size={12} />
          </Link>
        </div>
      </div>

      {/* Recent Orders */}
      <section className="bg-av-panel border border-pb-border rounded-sm">
        <div className="px-6 py-4 border-b border-pb-border flex items-center justify-between">
          <h2 className="text-sm uppercase tracking-[0.14em] text-av-ivory">Recent Orders</h2>
          <Link href="/account/orders" className="text-xs text-av-accent hover:underline inline-flex items-center gap-1">
            <span>All Orders</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        {summary.recentOrders.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-sm bg-av-raised border border-pb-border mx-auto flex items-center justify-center text-av-graphite">
              <Package size={20} />
            </div>
            <h3 className="text-base font-light text-av-ivory">No orders placed yet</h3>
            <p className="text-xs text-av-mist max-w-md mx-auto">
              When you place an order with Peak Bikes, your order confirmation, VAT receipt and live courier tracking will appear here.
            </p>
            <Link
              href="/bikes"
              className="inline-flex items-center gap-2 h-9 px-4 rounded-sm border border-av-accent/60 text-xs uppercase tracking-[0.12em] text-av-ivory hover:bg-av-accent hover:text-av-canvas transition-colors"
            >
              <span>Browse Bicycles</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-pb-border">
            {summary.recentOrders.map((order) => {
              const latestFulfilment = order.fulfilments[0]
              return (
                <div key={order.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-av-ivory font-normal">{order.orderNumber}</span>
                      <span className="px-2 py-0.5 rounded-sm bg-av-raised border border-pb-border text-[10px] uppercase tracking-[0.12em] text-av-mist">
                        {formatStatusLabel(order.status)}
                      </span>
                    </div>
                    <div className="text-xs text-av-graphite">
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
                    <span className="text-sm text-av-ivory">£{order.totalGbp.toFixed(2)}</span>
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="h-8 px-3 rounded-sm border border-pb-border text-xs text-av-mist hover:text-av-ivory hover:border-av-accent inline-flex items-center gap-1.5 transition-colors"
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
        <section className="bg-av-panel border border-pb-border rounded-sm">
          <div className="px-6 py-4 border-b border-pb-border flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-av-ivory">
            <Bell size={14} className="text-av-accent" />
            <h2>Account Notifications</h2>
          </div>
          {notifications.length === 0 ? (
            <div className="p-6 text-xs text-av-graphite">
              No account notifications yet. Updates on returns, support replies, and documents will appear here.
            </div>
          ) : (
            <div className="divide-y divide-pb-border">
              {notifications.map((n) => (
                <div key={n.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs text-av-ivory">{n.title}</div>
                    <div className="text-xs text-av-mist">{n.body}</div>
                  </div>
                  {n.action_url && (
                    <Link href={n.action_url} className="text-xs text-av-accent hover:underline shrink-0">
                      View
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-av-panel border border-pb-border rounded-sm">
          <div className="px-6 py-4 border-b border-pb-border flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-av-ivory">
              <FileText size={14} className="text-av-accent" />
              <h2>Recent Documents</h2>
            </div>
            <Link href="/account/documents" className="text-xs text-av-accent hover:underline">
              Documents Centre
            </Link>
          </div>
          {recentDocs.length === 0 ? (
            <div className="p-6 text-xs text-av-graphite">
              No invoices, receipts, or warranty certificates attached yet.
            </div>
          ) : (
            <div className="divide-y divide-pb-border">
              {recentDocs.map((d) => (
                <div key={d.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="text-av-ivory">{d.title || d.file_name}</div>
                    <div className="text-av-graphite uppercase tracking-wider text-[10px]">
                      {formatStatusLabel(d.doc_type)}
                    </div>
                  </div>
                  <Link href="/account/documents" className="text-av-accent hover:underline">
                    Open
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Account Security Notice */}
      <div className="bg-av-panel/60 border border-pb-border rounded-sm p-4 flex items-center justify-between gap-4 text-xs text-av-mist">
        <div className="flex items-center gap-2.5">
          <ShieldCheck size={16} className="text-pb-success shrink-0" />
          <span>
            Verified account: <span className="text-av-ivory">{customer.email}</span> · Preferred units:{' '}
            <span className="uppercase text-av-ivory">{customer.preferredUnits}</span>
          </span>
        </div>
        <Link href="/account/profile" className="text-av-accent hover:underline shrink-0">
          Manage Settings
        </Link>
      </div>
    </div>
  )
}
