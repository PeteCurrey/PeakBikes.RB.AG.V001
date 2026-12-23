import { z } from 'zod'

export const MOVEMENT_TYPES = [
  'goods_received',
  'order_allocation',
  'order_cancellation',
  'customer_return',
  'supplier_return',
  'stock_correction',
  'stocktake_adjustment',
  'damaged',
  'quarantined',
  'transfer_out',
  'transfer_in',
] as const

export type MovementType = (typeof MOVEMENT_TYPES)[number]

export const PO_STATUSES = [
  'draft',
  'submitted',
  'partially_received',
  'received',
  'cancelled',
] as const

export type PoStatus = (typeof PO_STATUSES)[number]

export interface StockLevelState {
  variantId: string
  locationId: string
  onHand: number
  reserved: number
  incoming: number
  damaged: number
  quarantined: number
  reorderPoint: number
  reorderQuantity: number
}

export interface StockMovementRecord {
  variantId: string
  locationId: string
  movementType: MovementType
  bucket: 'on_hand' | 'reserved' | 'incoming' | 'damaged' | 'quarantined'
  qtyBefore: number
  qtyChange: number
  qtyAfter: number
  reason: string
  referenceType: 'order' | 'purchase_order' | 'stocktake' | 'return' | 'transfer' | 'manual'
  referenceId: string | null
  actorId: string | null
}

/**
 * Core Stock Calculation Formula:
 * available_to_sell = max(0, on_hand - reserved - damaged - quarantined)
 * Reserved, damaged, and quarantined units are excluded from sellable stock.
 */
export function calculateAvailableToSell(level: Pick<
  StockLevelState,
  'onHand' | 'reserved' | 'damaged' | 'quarantined'
>): number {
  return Math.max(0, level.onHand - level.reserved - level.damaged - level.quarantined)
}

export function applyStockAdjustment(
  level: StockLevelState,
  params: {
    movementType: MovementType
    qtyDelta: number
    reason: string
    referenceType?: StockMovementRecord['referenceType']
    referenceId?: string | null
    actorId?: string | null
  }
): { next: StockLevelState; movement: StockMovementRecord } {
  const next = { ...level }
  const refType = params.referenceType ?? 'manual'
  const refId = params.referenceId ?? null
  const actorId = params.actorId ?? null

  if (params.movementType === 'damaged') {
    const after = level.damaged + params.qtyDelta
    if (after < 0) throw new Error('Damaged stock cannot be negative.')
    next.damaged = after
    return {
      next,
      movement: {
        variantId: level.variantId,
        locationId: level.locationId,
        movementType: params.movementType,
        bucket: 'damaged',
        qtyBefore: level.damaged,
        qtyChange: params.qtyDelta,
        qtyAfter: after,
        reason: params.reason,
        referenceType: refType,
        referenceId: refId,
        actorId,
      },
    }
  }

  if (params.movementType === 'quarantined') {
    const after = level.quarantined + params.qtyDelta
    if (after < 0) throw new Error('Quarantined stock cannot be negative.')
    next.quarantined = after
    return {
      next,
      movement: {
        variantId: level.variantId,
        locationId: level.locationId,
        movementType: params.movementType,
        bucket: 'quarantined',
        qtyBefore: level.quarantined,
        qtyChange: params.qtyDelta,
        qtyAfter: after,
        reason: params.reason,
        referenceType: refType,
        referenceId: refId,
        actorId,
      },
    }
  }

  const after = level.onHand + params.qtyDelta
  if (after < 0) {
    throw new Error('Stock on_hand cannot go negative.')
  }
  if (params.qtyDelta < 0 && after < level.reserved) {
    throw new Error('Cannot reduce on_hand below reserved units.')
  }
  next.onHand = after

  return {
    next,
    movement: {
      variantId: level.variantId,
      locationId: level.locationId,
      movementType: params.movementType,
      bucket: 'on_hand',
      qtyBefore: level.onHand,
      qtyChange: params.qtyDelta,
      qtyAfter: after,
      reason: params.reason,
      referenceType: refType,
      referenceId: refId,
      actorId,
    },
  }
}

export function reserveStock(
  level: StockLevelState,
  qty: number,
  orderId: string,
  actorId: string | null = null
): { next: StockLevelState; movement: StockMovementRecord } {
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new Error('Reservation quantity must be a positive integer.')
  }
  const available = calculateAvailableToSell(level)
  if (available < qty) {
    throw new Error(`Insufficient available stock: requested ${qty}, available ${available}.`)
  }
  const next: StockLevelState = {
    ...level,
    reserved: level.reserved + qty,
  }
  return {
    next,
    movement: {
      variantId: level.variantId,
      locationId: level.locationId,
      movementType: 'order_allocation',
      bucket: 'reserved',
      qtyBefore: level.reserved,
      qtyChange: qty,
      qtyAfter: next.reserved,
      reason: 'Order stock reservation',
      referenceType: 'order',
      referenceId: orderId,
      actorId,
    },
  }
}

export function releaseStock(
  level: StockLevelState,
  qty: number,
  orderId: string,
  actorId: string | null = null
): { next: StockLevelState; movement: StockMovementRecord } {
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new Error('Release quantity must be a positive integer.')
  }
  const releaseQty = Math.min(qty, level.reserved)
  const next: StockLevelState = {
    ...level,
    reserved: level.reserved - releaseQty,
  }
  return {
    next,
    movement: {
      variantId: level.variantId,
      locationId: level.locationId,
      movementType: 'order_cancellation',
      bucket: 'reserved',
      qtyBefore: level.reserved,
      qtyChange: -releaseQty,
      qtyAfter: next.reserved,
      reason: 'Order cancelled — reservation released',
      referenceType: 'order',
      referenceId: orderId,
      actorId,
    },
  }
}

export type ReturnDisposition = 'restock' | 'damaged' | 'quarantined'

export function processCustomerReturn(
  level: StockLevelState,
  qty: number,
  disposition: ReturnDisposition,
  returnId: string,
  actorId: string | null = null
): { next: StockLevelState; movement: StockMovementRecord } {
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new Error('Return quantity must be a positive integer.')
  }
  if (disposition === 'restock') {
    return applyStockAdjustment(level, {
      movementType: 'customer_return',
      qtyDelta: qty,
      reason: 'Customer return restocked to sellable inventory',
      referenceType: 'return',
      referenceId: returnId,
      actorId,
    })
  }
  if (disposition === 'damaged') {
    return applyStockAdjustment(level, {
      movementType: 'damaged',
      qtyDelta: qty,
      reason: 'Customer return flagged as damaged',
      referenceType: 'return',
      referenceId: returnId,
      actorId,
    })
  }
  return applyStockAdjustment(level, {
    movementType: 'quarantined',
    qtyDelta: qty,
    reason: 'Customer return placed in quarantine for inspection',
    referenceType: 'return',
    referenceId: returnId,
    actorId,
  })
}

export function computePoStatusFromItems(
  items: { qtyOrdered: number; qtyReceived: number }[]
): 'submitted' | 'partially_received' | 'received' {
  const anyReceived = items.some((i) => i.qtyReceived > 0)
  const allReceived = items.length > 0 && items.every((i) => i.qtyReceived >= i.qtyOrdered)
  if (allReceived) return 'received'
  if (anyReceived) return 'partially_received'
  return 'submitted'
}

export function calculateSuggestedReorderQty(params: {
  available: number
  incoming: number
  reorderPoint: number
  reorderQuantity: number
}): number {
  const projected = params.available + params.incoming
  if (projected > params.reorderPoint) return 0
  return Math.max(params.reorderQuantity, params.reorderPoint - projected + params.reorderQuantity)
}

export function estimateDemandForecast(params: {
  unitsSoldLast30Days: number
  available: number
  leadTimeDays: number
}): {
  dailyVelocityEstimate: number
  estimatedDaysOfCover: number | null
  assumptions: string
} {
  const dailyVelocity = Number((params.unitsSoldLast30Days / 30).toFixed(2))
  const daysOfCover =
    dailyVelocity > 0 ? Math.round(params.available / dailyVelocity) : null

  return {
    dailyVelocityEstimate: dailyVelocity,
    estimatedDaysOfCover: daysOfCover,
    assumptions: `Estimate based on 30-day trailing sales velocity (${params.unitsSoldLast30Days} units / 30 days) and ${params.leadTimeDays}-day supplier lead time.`,
  }
}

export const adjustmentInputSchema = z.object({
  variantId: z.string().uuid(),
  locationId: z.string().uuid(),
  movementType: z.enum([
    'goods_received',
    'stock_correction',
    'stocktake_adjustment',
    'damaged',
    'quarantined',
    'supplier_return',
    'customer_return',
  ]),
  qtyDelta: z.coerce.number().int().refine((n) => n !== 0, 'Quantity change cannot be 0'),
  reason: z.string().trim().min(3, 'Reason is required').max(300),
  referenceId: z.string().trim().optional(),
})

export const supplierInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(160),
  account_ref: z.string().trim().max(80).nullable().optional(),
  contact_name: z.string().trim().max(120).nullable().optional(),
  email: z.string().trim().email().nullable().optional().or(z.literal('')),
  phone: z.string().trim().max(50).nullable().optional(),
  website: z.string().trim().max(255).nullable().optional(),
  payment_terms: z.string().trim().max(80).default('Net 30'),
  lead_time_days: z.coerce.number().int().min(0).default(7),
  notes: z.string().trim().nullable().optional(),
  is_active: z.boolean().default(true),
  sells_online: z.boolean().default(false),
  stock_max_age_hours: z.coerce.number().int().min(1).max(720).default(24),
  column_map: z.partialRecord(z.enum(['barcode', 'supplier_sku', 'stock', 'lead_time_days', 'cost', 'rrp']), z.string().trim().max(80)).optional(),
})

export const createPoSchema = z.object({
  supplierId: z.string().uuid(),
  locationId: z.string().uuid(),
  expectedDeliveryDate: z.string().nullable().optional(),
  notes: z.string().trim().nullable().optional(),
  submitImmediately: z.boolean().default(false),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        qtyOrdered: z.coerce.number().int().min(1),
        unitCostGbp: z.coerce.number().min(0),
      })
    )
    .min(1),
})

export const receivePoSchema = z.object({
  purchaseOrderId: z.string().uuid(),
  receipts: z
    .array(
      z.object({
        itemId: z.string().uuid(),
        qtyToReceive: z.coerce.number().int().min(1),
      })
    )
    .min(1),
})
