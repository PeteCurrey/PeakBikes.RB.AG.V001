import { createSupabaseServiceClient } from '@/lib/supabase/server'

export interface CustomerOrderItemView {
  id: string
  productId: string | null
  variantId: string | null
  productName: string
  variantTitle: string
  sku: string
  unitPriceGbp: number
  taxRate: number
  vatAmountGbp: number
  discountAmountGbp: number
  lineTotalGbp: number
  qtyOrdered: number
  qtyFulfilled: number
  qtyReturned: number
  imageUrl: string | null
  productSlug: string | null
  isFitting: boolean
  isCancelled: boolean
}

export interface CustomerFulfilmentView {
  id: string
  carrier: string | null
  trackingNumber: string | null
  trackingUrl: string | null
  estimatedDeliveryAt: string | null
  dispatchedAt: string
  items: { orderItemId: string; qtyFulfilled: number }[]
}

export interface CustomerOrderSummary {
  id: string
  orderNumber: string
  status: string
  paymentStatus: string
  subtotalGbp: number
  discountTotalGbp: number
  shippingTotalGbp: number
  vatTotalGbp: number
  totalGbp: number
  currency: string
  createdAt: string
  confirmedAt: string | null
  items: CustomerOrderItemView[]
  fulfilments: CustomerFulfilmentView[]
}

export interface CustomerOrderDetail extends CustomerOrderSummary {
  shippingAddress: Record<string, string>
  billingAddress: Record<string, string>
  discountCode: string | null
  isCollection: boolean
  workshopJob: { reference: string; status: string; startsAt: string | null; link: string } | null
  documents: {
    id: string
    docType: string
    fileName: string
    mimeType: string
    fileSizeBytes: number
    createdAt: string
  }[]
}

function mapOrderItem(item: any): CustomerOrderItemView {
  return {
    id: String(item.id),
    productId: item.product_id ?? null,
    variantId: item.variant_id ?? null,
    productName: String(item.product_name),
    variantTitle: String(item.variant_title),
    sku: String(item.sku),
    unitPriceGbp: Number(item.unit_price_gbp),
    taxRate: Number(item.tax_rate ?? 0.2),
    vatAmountGbp: Number(item.vat_amount_gbp ?? 0),
    discountAmountGbp: Number(item.discount_amount_gbp ?? 0),
    lineTotalGbp: Number(item.line_total_gbp),
    qtyOrdered: Number(item.qty_ordered),
    qtyFulfilled: Number(item.qty_fulfilled ?? 0),
    qtyReturned: Number(item.qty_returned ?? 0),
    imageUrl: item.products?.image_url ?? null,
    productSlug: item.products?.slug ?? null,
    isFitting: item.line_kind === 'fitting',
    isCancelled: Boolean(item.cancelled_at),
  }
}

function mapFulfilment(f: any): CustomerFulfilmentView {
  return {
    id: String(f.id),
    carrier: f.carrier ?? null,
    trackingNumber: f.tracking_number ?? null,
    trackingUrl: f.tracking_url ?? null,
    estimatedDeliveryAt: f.estimated_delivery_at ?? null,
    dispatchedAt: String(f.dispatched_at),
    items: ((f.order_fulfilment_items as any[]) ?? []).map((fi) => ({
      orderItemId: String(fi.order_item_id),
      qtyFulfilled: Number(fi.qty_fulfilled),
    })),
  }
}

/**
 * Fetches paginated orders strictly scoped to `customerId`.
 * Explicitly projects customer-safe columns (never `unit_cost_gbp`,
 * internal admin notes, or `order_payments.raw_payload`).
 */
export async function getCustomerOrders(params: {
  customerId: string
  page?: number
  pageSize?: number
}): Promise<{ orders: CustomerOrderSummary[]; totalCount: number; page: number; pageSize: number }> {
  const page = Math.max(1, params.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 10))
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  const db = createSupabaseServiceClient()
  if (!db) {
    return { orders: [], totalCount: 0, page, pageSize }
  }

  const { data, count, error } = await db
    .from('orders')
    .select(
      `
      id, order_number, status, payment_status, subtotal_gbp, discount_total_gbp,
      shipping_total_gbp, vat_total_gbp, total_gbp, currency, created_at, confirmed_at,
      order_items (
        id, product_id, variant_id, product_name, variant_title, sku,
        unit_price_gbp, tax_rate, vat_amount_gbp, discount_amount_gbp,
        line_total_gbp, qty_ordered, qty_fulfilled, qty_returned, line_kind, cancelled_at,
        products ( image_url, slug )
      ),
      order_fulfilments (
        id, carrier, tracking_number, tracking_url, estimated_delivery_at, dispatched_at,
        order_fulfilment_items ( order_item_id, qty_fulfilled )
      )
    `,
      { count: 'exact' }
    )
    .eq('customer_id', params.customerId)
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error || !data) {
    return { orders: [], totalCount: 0, page, pageSize }
  }

  return {
    orders: data.map((o: any) => ({
      id: String(o.id),
      orderNumber: String(o.order_number),
      status: String(o.status),
      paymentStatus: String(o.payment_status),
      subtotalGbp: Number(o.subtotal_gbp),
      discountTotalGbp: Number(o.discount_total_gbp ?? 0),
      shippingTotalGbp: Number(o.shipping_total_gbp ?? 0),
      vatTotalGbp: Number(o.vat_total_gbp ?? 0),
      totalGbp: Number(o.total_gbp),
      currency: String(o.currency ?? 'GBP'),
      createdAt: String(o.created_at),
      confirmedAt: o.confirmed_at ?? null,
      items: ((o.order_items as any[]) ?? []).map(mapOrderItem),
      fulfilments: ((o.order_fulfilments as any[]) ?? []).map(mapFulfilment),
    })),
    totalCount: count ?? 0,
    page,
    pageSize,
  }
}

/**
 * Fetches a single order detail strictly verifying `customer_id = customerId` (IDOR-safe).
 */
export async function getCustomerOrderDetail(params: {
  customerId: string
  orderId: string
}): Promise<CustomerOrderDetail | null> {
  const db = createSupabaseServiceClient()
  if (!db) return null

  const { data: o, error } = await db
    .from('orders')
    .select(
      `
      id, order_number, status, payment_status, subtotal_gbp, discount_total_gbp,
      shipping_total_gbp, vat_total_gbp, total_gbp, currency, created_at, confirmed_at,
      shipping_address, billing_address, discount_code, delivery_method,
      service_bookings ( booking_reference, status, starts_at, access_token ),
      order_items (
        id, product_id, variant_id, product_name, variant_title, sku,
        unit_price_gbp, tax_rate, vat_amount_gbp, discount_amount_gbp,
        line_total_gbp, qty_ordered, qty_fulfilled, qty_returned, line_kind, cancelled_at,
        products ( image_url, slug )
      ),
      order_fulfilments (
        id, carrier, tracking_number, tracking_url, estimated_delivery_at, dispatched_at,
        order_fulfilment_items ( order_item_id, qty_fulfilled )
      ),
      order_documents (
        id, doc_type, file_name, mime_type, file_size_bytes, created_at
      )
    `
    )
    .eq('id', params.orderId)
    .eq('customer_id', params.customerId)
    .maybeSingle()

  if (error || !o) return null
  const job = [o.service_bookings as any].flat()[0] ?? null

  return {
    id: String(o.id),
    orderNumber: String(o.order_number),
    status: String(o.status),
    paymentStatus: String(o.payment_status),
    subtotalGbp: Number(o.subtotal_gbp),
    discountTotalGbp: Number(o.discount_total_gbp ?? 0),
    shippingTotalGbp: Number(o.shipping_total_gbp ?? 0),
    vatTotalGbp: Number(o.vat_total_gbp ?? 0),
    totalGbp: Number(o.total_gbp),
    currency: String(o.currency ?? 'GBP'),
    createdAt: String(o.created_at),
    confirmedAt: o.confirmed_at ?? null,
    shippingAddress: (o.shipping_address as Record<string, string>) ?? {},
    billingAddress: (o.billing_address as Record<string, string>) ?? {},
    discountCode: o.discount_code ?? null,
    isCollection: o.delivery_method === 'collection',
    workshopJob: job ? { reference: job.booking_reference, status: job.status, startsAt: job.starts_at, link: `/workshop/job/${job.access_token}` } : null,
    items: ((o.order_items as any[]) ?? []).map(mapOrderItem),
    fulfilments: ((o.order_fulfilments as any[]) ?? []).map(mapFulfilment),
    documents: ((o.order_documents as any[]) ?? []).map((d) => ({
      id: String(d.id),
      docType: String(d.doc_type),
      fileName: String(d.file_name),
      mimeType: String(d.mime_type),
      fileSizeBytes: Number(d.file_size_bytes),
      createdAt: String(d.created_at),
    })),
  }
}

export async function getCustomerDashboardSummary(customerId: string): Promise<{
  totalOrders: number
  activeOrdersCount: number
  addressCount: number
  recentOrders: CustomerOrderSummary[]
}> {
  const db = createSupabaseServiceClient()
  if (!db) {
    return { totalOrders: 0, activeOrdersCount: 0, addressCount: 0, recentOrders: [] }
  }

  const [ordersRes, activeRes, addrRes] = await Promise.all([
    getCustomerOrders({ customerId, page: 1, pageSize: 3 }),
    db
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customerId)
      .in('status', ['pending_payment', 'confirmed', 'partially_fulfilled']),
    db
      .from('customer_addresses')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customerId),
  ])

  return {
    totalOrders: ordersRes.totalCount,
    activeOrdersCount: activeRes.count ?? 0,
    addressCount: addrRes.count ?? 0,
    recentOrders: ordersRes.orders,
  }
}
