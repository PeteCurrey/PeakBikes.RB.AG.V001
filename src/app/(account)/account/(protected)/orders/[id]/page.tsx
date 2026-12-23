import { WORKSHOP_ADDRESS_LINE } from '@/config/facts'
import { isVatRegistered } from '@/config/legal'
import React from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ExternalLink, FileText, Package, Truck } from 'lucide-react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { formatSlotDay, formatSlotTime } from '@/lib/services/shared'
import { getCustomerOrderDetail } from '@/lib/customer/orders'
import { InvoiceDownloadButton } from '@/components/account/InvoiceDownloadButton'
import { Photo } from '@/components/ui/Photo'

export const dynamic = 'force-dynamic'

function formatStatus(s: string): string {
  return s.replace(/_/g, ' ')
}

export default async function CustomerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { customer } = await requireCustomerSession()
  const { id } = await params

  const order = await getCustomerOrderDetail({
    customerId: customer.id,
    orderId: id,
  })

  if (!order) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-5">
        <div>
          <Link
            href="/account/orders"
            className="inline-flex items-center gap-1.5 text-sm text-body hover:text-ink mb-2"
          >
            <ArrowLeft size={13} />
            <span>Back to My Orders</span>
          </Link>
          <h1 className="text-2xl font-normal text-ink tracking-tight">
            Order {order.orderNumber}
          </h1>
          <p className="text-sm text-muted mt-1">
            Placed on{' '}
            {new Date(order.createdAt).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-sm bg-surface border border-line text-sm text-ink">
            {formatStatus(order.status)}
          </span>
          <span className="px-3 py-1 rounded-sm bg-surface border border-brand/40 text-sm text-brand">
            Payment: {formatStatus(order.paymentStatus)}
          </span>
        </div>
      </div>

      {/* Delivery & Tracking Section */}
      <section className="bg-surface border border-line rounded-sm p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-sm text-ink">
          <Truck size={15} className="text-brand" />
          <h2>{order.isCollection ? 'Collection' : 'Delivery and tracking'}</h2>
        </div>

        {order.workshopJob && (
          <p className="text-base text-body">
            Workshop booking {order.workshopJob.reference}{order.workshopJob.status === 'cancelled' ? ' was cancelled.' : order.workshopJob.startsAt ? `: ${formatSlotDay(order.workshopJob.startsAt)} at ${formatSlotTime(order.workshopJob.startsAt)}.` : '.'}{' '}
            <Link href={order.workshopJob.link} className="font-medium text-brand underline underline-offset-4">See this booking</Link>
          </p>
        )}
        {order.isCollection ? (
          order.workshopJob && order.workshopJob.status !== 'cancelled' ? null : (
            <p className="text-base text-body">{order.status === 'fulfilled' ? 'You have collected this order.' : 'You chose to collect this order. We email you when it is ready.'}</p>
          )
        ) : order.fulfilments.length === 0 ? (
          <p className="text-sm text-body">
            Tracking has not yet been provided for this order. Once your order is dispatched, courier details and tracking references will appear here.
          </p>
        ) : (
          <div className="space-y-3">
            {order.fulfilments.map((f) => (
              <div
                key={f.id}
                className="p-4 rounded-sm bg-page border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 text-sm">
                  <div className="text-sm text-ink">
                    {f.carrier || 'Courier Assigned'}
                  </div>
                  <div className="text-body">
                    Tracking Reference:{' '}
                    <span className="text-ink">
                      {f.trackingNumber || 'Not yet provided'}
                    </span>
                  </div>
                  <div className="text-muted">
                    Dispatched{' '}
                    {new Date(f.dispatchedAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                    {f.estimatedDeliveryAt
                      ? ` · Estimated delivery: ${new Date(f.estimatedDeliveryAt).toLocaleDateString('en-GB')}`
                      : ''}
                  </div>
                </div>

                {f.trackingUrl && (
                  <a
                    href={f.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary self-start"
                  >
                    <span>Track Shipment</span>
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Purchased Items */}
      <section className="bg-surface border border-line rounded-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-line flex items-center gap-2 text-sm text-ink">
          <Package size={15} className="text-brand" />
          <h2>Items Ordered</h2>
        </div>

        <div className="divide-y divide-line">
          {order.items.map((item) => (
            <div key={item.id} className="p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-14 h-14 rounded-sm bg-page border border-line overflow-hidden shrink-0 flex items-center justify-center text-muted">
                  {item.imageUrl ? (
                    <Photo src={item.imageUrl} alt={item.productName} width={56} height={56} className="w-full h-full object-cover" sizes="56px" />
                  ) : (
                    <Package size={18} />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm text-ink truncate">{item.productName}</div>
                  <div className="text-sm text-body">
                    {item.isFitting ? 'Fitted in our workshop' : `${item.variantTitle} · SKU: ${item.sku}`}{item.isCancelled ? ' · Cancelled' : ''}
                  </div>
                  <div className="text-sm text-muted mt-0.5">
                    Qty: {item.qtyOrdered} × £{item.unitPriceGbp.toFixed(2)}
                    {item.qtyFulfilled > 0 && !item.isFitting ? ` · ${order.isCollection ? 'Collected' : 'Sent'}: ${item.qtyFulfilled}` : ''}
                  </div>
                </div>
              </div>
              <div className="text-sm text-ink shrink-0">£{item.lineTotalGbp.toFixed(2)}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Totals, Addresses & Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface border border-line rounded-sm p-6 space-y-3 text-sm">
          <h2 className="text-sm text-ink pb-2 border-b border-line">
            Order Summary
          </h2>
          <div className="flex justify-between text-body">
            <span>Subtotal</span>
            <span>£{order.subtotalGbp.toFixed(2)}</span>
          </div>
          {order.discountTotalGbp > 0 && (
            <div className="flex justify-between text-success">
              <span>Discount {order.discountCode ? `(${order.discountCode})` : ''}</span>
              <span>-£{order.discountTotalGbp.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-body">
            <span>Shipping</span>
            <span>£{order.shippingTotalGbp.toFixed(2)}</span>
          </div>
          {isVatRegistered() && (
            <div className="flex justify-between text-body">
              <span>Included VAT</span>
              <span>£{order.vatTotalGbp.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-base text-ink pt-3 border-t border-line">
            <span>Total</span>
            <span>£{order.totalGbp.toFixed(2)}</span>
          </div>
        </section>

        <section className="bg-surface border border-line rounded-sm p-6 space-y-4">
          <h2 className="text-sm text-ink pb-2 border-b border-line">
            {order.isCollection ? 'Collection and documents' : 'Delivery address and documents'}
          </h2>

          {order.isCollection ? <p className="text-sm text-body">Collect from {WORKSHOP_ADDRESS_LINE}.</p> : <div className="text-sm text-body space-y-1">
            <div className="text-ink">{order.shippingAddress.line1 || 'Not recorded'}</div>
            {order.shippingAddress.line2 && <div>{order.shippingAddress.line2}</div>}
            <div>
              {[order.shippingAddress.city, order.shippingAddress.postcode]
                .filter(Boolean)
                .join(', ')}
            </div>
            <div>{order.shippingAddress.country || 'GB'}</div>
          </div>}

          <div className="pt-3 border-t border-line space-y-2">
            <div className="flex items-center gap-2 text-sm text-body">
              <FileText size={13} className="text-brand" />
              <span>Invoices & Receipts</span>
            </div>
            {order.documents.length === 0 ? (
              <p className="text-sm text-muted">
                No downloadable invoice or receipt has been attached to this order yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {order.documents.map((doc) => (
                  <InvoiceDownloadButton
                    key={doc.id}
                    documentId={doc.id}
                    fileName={doc.fileName}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
