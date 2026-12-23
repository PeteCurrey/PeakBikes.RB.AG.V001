import { z } from 'zod'

export const ORDER_STATUSES = [
  'pending_payment',
  'confirmed',
  'partially_fulfilled',
  'fulfilled',
  'cancelled',
  'refunded',
] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const PAYMENT_STATUSES = [
  'unpaid',
  'authorized',
  'paid',
  'failed',
  'partially_refunded',
  'refunded',
] as const

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export interface OrderLineCalculationInput {
  unitPriceGbp: number
  qty: number
  taxRate: number // e.g. 0.20 for 20% UK VAT, 0 for zero-rated
  discountGbp?: number
}

export interface OrderTotalsSummary {
  subtotalGbp: number
  discountTotalGbp: number
  shippingTotalGbp: number
  vatTotalGbp: number
  totalGbp: number
}

export function roundGbp(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export interface ShippingRuleConfig {
  baseRateGbp: number
  freeThresholdGbp: number | null
  excludedShippingClasses?: string[]
}

export const DEFAULT_SHIPPING_RULE: ShippingRuleConfig = {
  baseRateGbp: 4.99,
  freeThresholdGbp: 50,
  excludedShippingClasses: [],
}

/**
 * Computes UK VAT-inclusive retail totals using configurable shipping & tax rules:
 * - VAT extracted cleanly from VAT-inclusive line totals: vat = lineTotal - lineTotal / (1 + taxRate)
 * - Free shipping threshold & exclusions driven by shipping_methods config
 */
export function calculateOrderTotals(
  lines: (OrderLineCalculationInput & { shippingClass?: string })[],
  shippingRule: ShippingRuleConfig = DEFAULT_SHIPPING_RULE
): OrderTotalsSummary {
  let subtotal = 0
  let discountTotal = 0
  let vatTotal = 0
  let hasExcludedClass = false

  for (const line of lines) {
    const gross = roundGbp(line.unitPriceGbp * line.qty)
    const discount = Math.min(gross, Math.max(0, roundGbp(line.discountGbp ?? 0)))
    const netLine = roundGbp(gross - discount)
    const vat =
      line.taxRate > 0 ? roundGbp(netLine - netLine / (1 + line.taxRate)) : 0

    if (
      line.shippingClass &&
      shippingRule.excludedShippingClasses?.includes(line.shippingClass)
    ) {
      hasExcludedClass = true
    }

    subtotal = roundGbp(subtotal + gross)
    discountTotal = roundGbp(discountTotal + discount)
    vatTotal = roundGbp(vatTotal + vat)
  }

  const afterDiscount = roundGbp(subtotal - discountTotal)
  const qualifiesFree =
    !hasExcludedClass &&
    shippingRule.freeThresholdGbp !== null &&
    afterDiscount >= shippingRule.freeThresholdGbp

  const shipping =
    afterDiscount === 0 || qualifiesFree ? 0 : roundGbp(shippingRule.baseRateGbp)

  const total = roundGbp(afterDiscount + shipping)
  return {
    subtotalGbp: subtotal,
    discountTotalGbp: discountTotal,
    shippingTotalGbp: shipping,
    vatTotalGbp: vatTotal,
    totalGbp: total,
  }
}

export function computeOrderStatusAfterFulfilment(
  items: { qtyOrdered: number; qtyFulfilled: number }[]
): 'confirmed' | 'partially_fulfilled' | 'fulfilled' {
  const anyFulfilled = items.some((i) => i.qtyFulfilled > 0)
  const allFulfilled = items.length > 0 && items.every((i) => i.qtyFulfilled >= i.qtyOrdered)
  if (allFulfilled) return 'fulfilled'
  if (anyFulfilled) return 'partially_fulfilled'
  return 'confirmed'
}

export function computePaymentStatusAfterRefund(params: {
  orderTotalGbp: number
  alreadyRefundedGbp: number
  newRefundGbp: number
}): { nextPaymentStatus: 'partially_refunded' | 'refunded'; totalRefundedGbp: number } {
  const totalRefunded = roundGbp(params.alreadyRefundedGbp + params.newRefundGbp)
  if (totalRefunded > params.orderTotalGbp) {
    throw new Error('Refund amount cannot exceed total paid order amount.')
  }
  return {
    nextPaymentStatus: totalRefunded >= params.orderTotalGbp ? 'refunded' : 'partially_refunded',
    totalRefundedGbp: totalRefunded,
  }
}

const addressSchema = z.object({
  line1: z.string().trim().min(2).max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(100),
  postcode: z.string().trim().min(3).max(12),
  country: z.string().trim().default('GB'),
})

export const checkoutInputSchema = z.object({
  idempotencyKey: z.string().trim().min(6).max(120),
  replacesKey: z.string().trim().min(6).max(120).optional(),
  customerEmail: z.string().trim().email(),
  customerName: z.string().trim().min(2).max(140),
  customerPhone: z.string().trim().max(40).optional(),
  method: z.enum(['delivery', 'collection']).default('delivery'),
  /** Needed for delivery. A customer who collects has no address to give. */
  shippingAddress: addressSchema.optional(),
  billingAddress: addressSchema.optional(),
  visit: z
    .object({
      startsAt: z.string().datetime({ offset: true }).nullish(),
      bikeType: z.string().trim().min(2, 'Choose your type of bike.').max(60),
      bikeId: z.string().uuid().nullish(),
      bikeName: z.string().trim().max(160).nullish(),
      notes: z.string().trim().max(1000).nullish(),
      packageSlug: z.string().trim().max(120).nullish(),
    })
    .optional(),
  discountCode: z.string().trim().max(40).optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        qty: z.coerce.number().int().min(1).max(20),
        fit: z.boolean().optional(),
      })
    )
    .min(1),
})

export const paymentWebhookSchema = z.object({
  provider: z.string().trim().default('stripe'),
  providerEventId: z.string().trim().min(4),
  orderId: z.string().uuid(),
  paymentIntentId: z.string().trim().optional(),
  eventType: z.enum([
    'payment_succeeded',
    'payment_pending',
    'payment_failed',
    'reservation_expired',
    'refund_succeeded',
    'dispute_created',
  ]),
  amountGbp: z.coerce.number().min(0).optional(),
})

export type PaymentWebhookPayload = z.infer<typeof paymentWebhookSchema>

export const fulfilOrderSchema = z.object({
  orderId: z.string().uuid(),
  carrier: z.string().trim().max(80).optional(),
  trackingNumber: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(300).optional(),
  items: z
    .array(
      z.object({
        orderItemId: z.string().uuid(),
        qtyToFulfil: z.coerce.number().int().min(1),
      })
    )
    .min(1),
})

export const returnOrderSchema = z.object({
  orderId: z.string().uuid(),
  reason: z.string().trim().min(3).max(300),
  refundAmountGbp: z.coerce.number().min(0),
  items: z
    .array(
      z.object({
        orderItemId: z.string().uuid(),
        qtyReturned: z.coerce.number().int().min(1),
        disposition: z.enum(['restock', 'damaged', 'quarantined']),
      })
    )
    // Empty when money is refunded for goods that were never sent
    .default([]),
}).refine((r) => r.items.length > 0 || r.refundAmountGbp > 0, 'Choose items to return or an amount to refund.')
