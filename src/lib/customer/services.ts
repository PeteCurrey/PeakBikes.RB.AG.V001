import { z } from 'zod'

export const RETURN_STATUSES = [
  'requested',
  'submitted',
  'under_review',
  'approved',
  'rejected',
  'awaiting_return',
  'return_in_transit',
  'received',
  'inspection',
  'refund_processing',
  'refunded',
  'closed',
] as const

export type ReturnStatus = (typeof RETURN_STATUSES)[number]

export const RETURN_REASONS = [
  'wrong_size_or_fit',
  'not_as_expected',
  'damaged_in_transit',
  'faulty_or_defective',
  'wrong_item_received',
  'changed_mind',
  'warranty_claim',
] as const

export type ReturnReason = (typeof RETURN_REASONS)[number]

export const SUPPORT_CATEGORIES = [
  'orders_delivery',
  'returns_refunds',
  'bike_components',
  'warranty',
  'technical_support',
  'payments',
  'general',
] as const

export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number]

export const SUPPORT_STATUSES = [
  'open',
  'in_progress',
  'pending_customer',
  'resolved',
  'closed',
] as const

export type SupportStatus = (typeof SUPPORT_STATUSES)[number]

export const SUPPORT_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const

export const DOCUMENT_CATEGORIES = [
  'invoice',
  'receipt',
  'credit_note',
  'refund_confirmation',
  'return_label',
  'warranty_certificate',
  'ownership_record',
  'service_record',
  'other',
] as const

export const ELIGIBLE_RETURN_ORDER_STATUSES = new Set([
  'confirmed',
  'partially_fulfilled',
  'fulfilled',
])

export const ACTIVE_RETURN_STATUSES = new Set<string>([
  'requested',
  'submitted',
  'under_review',
  'approved',
  'awaiting_return',
  'return_in_transit',
  'received',
  'inspection',
  'refund_processing',
])

const ALLOWED_ADMIN_RETURN_TRANSITIONS: Record<string, string[]> = {
  requested: ['under_review', 'approved', 'rejected', 'awaiting_return', 'closed'],
  submitted: ['under_review', 'approved', 'rejected', 'awaiting_return', 'closed'],
  under_review: ['approved', 'rejected', 'awaiting_return', 'closed'],
  approved: ['awaiting_return', 'return_in_transit', 'received', 'inspection', 'refund_processing', 'refunded', 'closed'],
  awaiting_return: ['return_in_transit', 'received', 'inspection', 'closed'],
  return_in_transit: ['received', 'inspection', 'closed'],
  received: ['inspection', 'refund_processing', 'refunded', 'rejected', 'closed'],
  inspection: ['approved', 'rejected', 'refund_processing', 'refunded', 'closed'],
  refund_processing: ['refunded', 'closed'],
  refunded: ['closed'],
  rejected: ['closed'],
  closed: [],
}

export function isValidAdminReturnTransition(currentStatus: string, nextStatus: string): boolean {
  if (currentStatus === nextStatus) return true
  const allowed = ALLOWED_ADMIN_RETURN_TRANSITIONS[currentStatus] ?? []
  return allowed.includes(nextStatus)
}

export function computeReturnableQty(params: {
  qtyOrdered: number
  qtyReturned: number
  pendingReturnQty: number
}): number {
  return Math.max(0, params.qtyOrdered - params.qtyReturned - params.pendingReturnQty)
}

export function isOrderEligibleForReturn(order: {
  status: string
  paymentStatus: string
  items: { qtyOrdered: number; qtyReturned: number; pendingReturnQty?: number }[]
}): boolean {
  if (!ELIGIBLE_RETURN_ORDER_STATUSES.has(order.status)) return false
  if (order.paymentStatus === 'unpaid' || order.paymentStatus === 'failed') return false
  return order.items.some(
    (i) =>
      computeReturnableQty({
        qtyOrdered: i.qtyOrdered,
        qtyReturned: i.qtyReturned,
        pendingReturnQty: i.pendingReturnQty ?? 0,
      }) > 0
  )
}

export const customerReturnCreateSchema = z.object({
  orderId: z.string().uuid(),
  reason: z.enum(RETURN_REASONS),
  customerNotes: z.string().trim().min(5, 'Please provide details about your return.').max(1500),
  items: z
    .array(
      z.object({
        orderItemId: z.string().uuid(),
        qty: z.coerce.number().int().min(1).max(20),
      })
    )
    .min(1, 'Select at least one item to return.'),
})

export const adminReturnUpdateSchema = z.object({
  returnId: z.string().uuid(),
  status: z.enum(RETURN_STATUSES),
  returnInstructions: z.string().trim().max(1000).optional().nullable(),
  returnCarrier: z.string().trim().max(80).optional().nullable(),
  returnTrackingNumber: z.string().trim().max(120).optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
})

export const customerTicketCreateSchema = z.object({
  subject: z.string().trim().min(4, 'Subject must be at least 4 characters.').max(200),
  category: z.enum(SUPPORT_CATEGORIES),
  priority: z.enum(['low', 'normal', 'high']).default('normal'),
  description: z.string().trim().min(10, 'Please describe your enquiry in detail.').max(3000),
  orderId: z.string().uuid().optional().nullable(),
  returnId: z.string().uuid().optional().nullable(),
})

export const customerTicketReplySchema = z.object({
  body: z.string().trim().min(1, 'Message cannot be empty.').max(3000),
})

export const adminTicketReplySchema = z.object({
  ticketId: z.string().uuid(),
  body: z.string().trim().min(1).max(3000),
  isInternalNote: z.boolean().default(false),
  nextStatus: z.enum(SUPPORT_STATUSES).optional(),
})
