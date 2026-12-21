import React from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, MapPin, Package, ShieldCheck, Truck } from 'lucide-react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { getCustomerDashboardSummary } from '@/lib/customer/orders'

export const dynamic = 'force-dynamic'

function formatStatusLabel(status: string): string {
  return status.replace(/_/g, ' ')
}

export default async function AccountOverviewPage() {
  const { customer } = await requireCustomerSession()
  const summary = await getCustomerDashboardSummary(customer.id)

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
            Manage your Peak Bikes orders, delivery tracking, saved addresses and account preferences.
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

      {/* Account Completion Prompts (only when real data is missing) */}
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

      {/* Real Account Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-av-panel border border-pb-border rounded-sm p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-av-graphite mb-3">
            <span>Total Orders</span>
            <Package size={15} className="text-av-accent" />
          </div>
          <div className="text-2xl font-light text-av-ivory">{summary.totalOrders}</div>
          <Link href="/account/orders" className="inline-flex items-center gap-1 text-xs text-av-accent hover:underline mt-2">
            <span>View order history</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="bg-av-panel border border-pb-border rounded-sm p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-av-graphite mb-3">
            <span>Active Deliveries</span>
            <Truck size={15} className="text-av-accent" />
          </div>
          <div className="text-2xl font-light text-av-ivory">{summary.activeOrdersCount}</div>
          <div className="text-xs text-av-mist mt-2">
            {summary.activeOrdersCount > 0 ? 'Orders currently in progress' : 'No active shipments'}
          </div>
        </div>

        <div className="bg-av-panel border border-pb-border rounded-sm p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-av-graphite mb-3">
            <span>Saved Addresses</span>
            <MapPin size={15} className="text-av-accent" />
          </div>
          <div className="text-2xl font-light text-av-ivory">{summary.addressCount}</div>
          <Link href="/account/addresses" className="inline-flex items-center gap-1 text-xs text-av-accent hover:underline mt-2">
            <span>Manage address book</span>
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
