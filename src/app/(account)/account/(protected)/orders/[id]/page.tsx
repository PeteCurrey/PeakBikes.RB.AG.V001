import { isVatRegistered } from '@/config/legal'
import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { ArrowLeft, ExternalLink, FileText, Package, Truck } from 'lucide-react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { getCustomerOrderDetail } from '@/lib/customer/orders'
import { InvoiceDownloadButton } from '@/components/account/InvoiceDownloadButton'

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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-pb-border pb-5">
        <div>
          <Link
            href="/account/orders"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] text-av-mist hover:text-av-ivory mb-2"
          >
            <ArrowLeft size={13} />
            <span>Back to My Orders</span>
          </Link>
          <h1 className="text-2xl font-light text-av-ivory tracking-tight">
            Order {order.orderNumber}
          </h1>
          <p className="text-xs text-av-graphite mt-1">
            Placed on{' '}
            {new Date(order.createdAt).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-sm bg-av-panel border border-pb-border text-xs uppercase tracking-[0.12em] text-av-ivory">
            {formatStatus(order.status)}
          </span>
          <span className="px-3 py-1 rounded-sm bg-av-panel border border-av-accent/40 text-xs uppercase tracking-[0.12em] text-av-accent">
            Payment: {formatStatus(order.paymentStatus)}
          </span>
        </div>
      </div>

      {/* Delivery & Tracking Section */}
      <section className="bg-av-panel border border-pb-border rounded-sm p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-xs uppercase tracking-[0.14em] text-av-ivory">
          <Truck size={15} className="text-av-accent" />
          <h2>Delivery & Tracking</h2>
        </div>

        {order.fulfilments.length === 0 ? (
          <p className="text-sm text-av-mist">
            Tracking has not yet been provided for this order. Once your order is dispatched, courier details and tracking references will appear here.
          </p>
        ) : (
          <div className="space-y-3">
            {order.fulfilments.map((f) => (
              <div
                key={f.id}
                className="p-4 rounded-sm bg-av-canvas border border-pb-border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 text-xs">
                  <div className="text-sm text-av-ivory">
                    {f.carrier || 'Courier Assigned'}
                  </div>
                  <div className="text-av-mist">
                    Tracking Reference:{' '}
                    <span className="text-av-ivory">
                      {f.trackingNumber || 'Not yet provided'}
                    </span>
                  </div>
                  <div className="text-av-graphite">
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
                    className="h-9 px-4 rounded-sm border border-av-accent/60 text-xs uppercase tracking-[0.12em] text-av-ivory hover:bg-av-accent hover:text-av-canvas transition-colors inline-flex items-center gap-1.5 self-start sm:self-auto"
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
      <section className="bg-av-panel border border-pb-border rounded-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-pb-border flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-av-ivory">
          <Package size={15} className="text-av-accent" />
          <h2>Items Ordered</h2>
        </div>

        <div className="divide-y divide-pb-border">
          {order.items.map((item) => (
            <div key={item.id} className="p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-14 h-14 rounded-sm bg-av-canvas border border-pb-border overflow-hidden shrink-0 flex items-center justify-center text-av-graphite">
                  {item.imageUrl ? (
                    <Image src={item.imageUrl} alt={item.productName} width={56} height={56} className="w-full h-full object-cover" />
                  ) : (
                    <Package size={18} />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm text-av-ivory truncate">{item.productName}</div>
                  <div className="text-xs text-av-mist">
                    {item.variantTitle} · SKU: {item.sku}
                  </div>
                  <div className="text-xs text-av-graphite mt-0.5">
                    Qty: {item.qtyOrdered} × £{item.unitPriceGbp.toFixed(2)}
                    {item.qtyFulfilled > 0 ? ` · Fulfilled: ${item.qtyFulfilled}` : ''}
                  </div>
                </div>
              </div>
              <div className="text-sm text-av-ivory shrink-0">£{item.lineTotalGbp.toFixed(2)}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Totals, Addresses & Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-av-panel border border-pb-border rounded-sm p-6 space-y-3 text-sm">
          <h2 className="text-xs uppercase tracking-[0.14em] text-av-ivory pb-2 border-b border-pb-border">
            Order Summary
          </h2>
          <div className="flex justify-between text-av-mist">
            <span>Subtotal</span>
            <span>£{order.subtotalGbp.toFixed(2)}</span>
          </div>
          {order.discountTotalGbp > 0 && (
            <div className="flex justify-between text-pb-success">
              <span>Discount {order.discountCode ? `(${order.discountCode})` : ''}</span>
              <span>-£{order.discountTotalGbp.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-av-mist">
            <span>Shipping</span>
            <span>£{order.shippingTotalGbp.toFixed(2)}</span>
          </div>
          {isVatRegistered() && (
            <div className="flex justify-between text-av-mist">
              <span>Included VAT</span>
              <span>£{order.vatTotalGbp.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-base text-av-ivory pt-3 border-t border-pb-border">
            <span>Total</span>
            <span>£{order.totalGbp.toFixed(2)}</span>
          </div>
        </section>

        <section className="bg-av-panel border border-pb-border rounded-sm p-6 space-y-4">
          <h2 className="text-xs uppercase tracking-[0.14em] text-av-ivory pb-2 border-b border-pb-border">
            Delivery Address & Documents
          </h2>

          <div className="text-xs text-av-mist space-y-1">
            <div className="text-av-ivory">{order.shippingAddress.line1 || 'Not recorded'}</div>
            {order.shippingAddress.line2 && <div>{order.shippingAddress.line2}</div>}
            <div>
              {[order.shippingAddress.city, order.shippingAddress.postcode]
                .filter(Boolean)
                .join(', ')}
            </div>
            <div>{order.shippingAddress.country || 'GB'}</div>
          </div>

          <div className="pt-3 border-t border-pb-border space-y-2">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-av-mist">
              <FileText size={13} className="text-av-accent" />
              <span>Invoices & Receipts</span>
            </div>
            {order.documents.length === 0 ? (
              <p className="text-xs text-av-graphite">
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
