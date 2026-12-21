import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, ArrowRight, Package } from 'lucide-react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { getCustomerOrders } from '@/lib/customer/orders'

export const dynamic = 'force-dynamic'

function formatStatus(s: string): string {
  return s.replace(/_/g, ' ')
}

export default async function CustomerOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const { customer } = await requireCustomerSession()
  const resolvedParams = await searchParams
  const page = Math.max(1, Number(resolvedParams.page || '1') || 1)
  const pageSize = 10

  const { orders, totalCount } = await getCustomerOrders({
    customerId: customer.id,
    page,
    pageSize,
  })

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))

  return (
    <div className="space-y-6">
      <div className="border-b border-pb-border pb-5">
        <p className="text-[11px] uppercase tracking-[0.18em] text-av-accent mb-1.5">Order History</p>
        <h1 className="text-2xl font-light text-av-ivory tracking-tight">My Orders</h1>
        <p className="text-sm text-av-mist mt-1">
          Review your Peak Bikes purchases, payment statuses, and live courier tracking.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="bg-av-panel border border-pb-border rounded-sm p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-sm bg-av-raised border border-pb-border mx-auto flex items-center justify-center text-av-graphite">
            <Package size={20} />
          </div>
          <h2 className="text-lg font-light text-av-ivory">No orders found</h2>
          <p className="text-xs text-av-mist max-w-md mx-auto">
            You have not placed any orders on this account yet.
          </p>
          <Link
            href="/bikes"
            className="inline-flex items-center gap-2 h-9 px-4 rounded-sm border border-av-accent/60 text-xs uppercase tracking-[0.12em] text-av-ivory hover:bg-av-accent hover:text-av-canvas transition-colors"
          >
            <span>Shop Bicycles</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const firstImage = order.items.find((i) => i.imageUrl)?.imageUrl
            const itemCount = order.items.reduce((sum, i) => sum + i.qtyOrdered, 0)
            const fulfilment = order.fulfilments[0]

            return (
              <div
                key={order.id}
                className="bg-av-panel border border-pb-border rounded-sm p-5 flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-sm bg-av-canvas border border-pb-border overflow-hidden shrink-0 flex items-center justify-center text-av-graphite">
                    {firstImage ? (
                      <Image src={firstImage} alt={order.orderNumber} width={64} height={64} className="w-full h-full object-cover" />
                    ) : (
                      <Package size={20} />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-base text-av-ivory font-normal">{order.orderNumber}</span>
                      <span className="px-2 py-0.5 rounded-sm bg-av-raised border border-pb-border text-[10px] uppercase tracking-[0.12em] text-av-mist">
                        {formatStatus(order.status)}
                      </span>
                      <span className="px-2 py-0.5 rounded-sm bg-av-canvas border border-pb-border text-[10px] uppercase tracking-[0.12em] text-av-accent">
                        Payment: {formatStatus(order.paymentStatus)}
                      </span>
                    </div>

                    <div className="text-xs text-av-graphite">
                      Placed{' '}
                      {new Date(order.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      · {itemCount} item{itemCount === 1 ? '' : 's'}
                      {fulfilment?.carrier ? ` · Courier: ${fulfilment.carrier}` : ''}
                    </div>

                    <div className="text-xs text-av-mist line-clamp-1">
                      {order.items.map((i) => `${i.productName} (${i.qtyOrdered})`).join(', ')}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-5 pt-3 md:pt-0 border-t md:border-t-0 border-pb-border">
                  <div className="text-left md:text-right">
                    <div className="text-[10px] uppercase tracking-[0.12em] text-av-graphite">Total</div>
                    <div className="text-base text-av-ivory">£{order.totalGbp.toFixed(2)}</div>
                  </div>
                  <Link
                    href={`/account/orders/${order.id}`}
                    className="h-9 px-4 rounded-sm border border-av-accent/60 bg-av-accent/10 text-xs uppercase tracking-[0.12em] text-av-ivory hover:bg-av-accent hover:text-av-canvas transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>Order Details</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            )
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-av-mist">
              <span>
                Page {page} of {totalPages} ({totalCount} orders)
              </span>
              <div className="flex items-center gap-2">
                {page > 1 && (
                  <Link
                    href={`/account/orders?page=${page - 1}`}
                    className="h-8 px-3 rounded-sm border border-pb-border hover:border-av-accent inline-flex items-center gap-1"
                  >
                    <ArrowLeft size={12} />
                    <span>Previous</span>
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/account/orders?page=${page + 1}`}
                    className="h-8 px-3 rounded-sm border border-pb-border hover:border-av-accent inline-flex items-center gap-1"
                  >
                    <span>Next</span>
                    <ArrowRight size={12} />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
