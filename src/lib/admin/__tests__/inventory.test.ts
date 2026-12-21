import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyStockAdjustment,
  calculateAvailableToSell,
  calculateSuggestedReorderQty,
  computePoStatusFromItems,
  estimateDemandForecast,
  processCustomerReturn,
  releaseStock,
  reserveStock,
  type StockLevelState,
} from '../inventory.ts'
import { SYSTEM_ROLES, hasPermission, requiresMfaForRoles } from '../permissions.ts'

function makeLevel(overrides: Partial<StockLevelState> = {}): StockLevelState {
  return {
    variantId: 'var-1',
    locationId: 'loc-1',
    onHand: 5,
    reserved: 0,
    incoming: 0,
    damaged: 0,
    quarantined: 0,
    reorderPoint: 2,
    reorderQuantity: 5,
    ...overrides,
  }
}

test('1. Stock receipts increment onHand and generate goods_received movement', () => {
  const initial = makeLevel({ onHand: 2 })
  const { next, movement } = applyStockAdjustment(initial, {
    movementType: 'goods_received',
    qtyDelta: 4,
    reason: 'PO-1001 delivery',
    referenceType: 'purchase_order',
    referenceId: 'po-1',
  })
  assert.equal(next.onHand, 6)
  assert.equal(calculateAvailableToSell(next), 6)
  assert.equal(movement.movementType, 'goods_received')
  assert.equal(movement.qtyBefore, 2)
  assert.equal(movement.qtyAfter, 6)
})

test('2. Stock reservations reduce available_to_sell without changing onHand', () => {
  const initial = makeLevel({ onHand: 5, reserved: 1 })
  assert.equal(calculateAvailableToSell(initial), 4)

  const { next, movement } = reserveStock(initial, 2, 'order-101')
  assert.equal(next.onHand, 5)
  assert.equal(next.reserved, 3)
  assert.equal(calculateAvailableToSell(next), 2)
  assert.equal(movement.movementType, 'order_allocation')
})

test('3. Concurrent reservations cannot oversell the final available unit', async () => {
  // Simulate an atomic row-locked inventory cell (mirroring SELECT ... FOR UPDATE)
  let sharedLevel = makeLevel({ onHand: 1, reserved: 0 })
  let lock = Promise.resolve()

  const tryAtomicReserve = (orderId: string) => {
    const attempt = lock.then(() => {
      const { next } = reserveStock(sharedLevel, 1, orderId)
      sharedLevel = next
      return orderId
    })
    lock = attempt.catch(() => {})
    return attempt
  }

  const results = await Promise.allSettled([
    tryAtomicReserve('order-A'),
    tryAtomicReserve('order-B'),
  ])

  const fulfilled = results.filter((r) => r.status === 'fulfilled')
  const rejected = results.filter((r) => r.status === 'rejected')
  assert.equal(fulfilled.length, 1)
  assert.equal(rejected.length, 1)
  assert.equal(calculateAvailableToSell(sharedLevel), 0)
})

test('4. Order cancellations release reserved stock back to available', () => {
  const initial = makeLevel({ onHand: 4, reserved: 2 })
  const { next, movement } = releaseStock(initial, 2, 'order-101')
  assert.equal(next.reserved, 0)
  assert.equal(calculateAvailableToSell(next), 4)
  assert.equal(movement.movementType, 'order_cancellation')
  assert.equal(movement.qtyChange, -2)
})

test('5. Stock adjustments block reducing onHand below reserved or negative', () => {
  const initial = makeLevel({ onHand: 3, reserved: 2 })
  assert.throws(() =>
    applyStockAdjustment(initial, {
      movementType: 'stock_correction',
      qtyDelta: -2,
      reason: 'Invalid reduction below reserved',
    })
  )
})

test('6. Damaged and quarantined stock are excluded from available_to_sell', () => {
  let level = makeLevel({ onHand: 10, reserved: 2 })
  level = applyStockAdjustment(level, {
    movementType: 'damaged',
    qtyDelta: 3,
    reason: 'Fork stanchion scratch',
  }).next
  level = applyStockAdjustment(level, {
    movementType: 'quarantined',
    qtyDelta: 1,
    reason: 'Pending safety check',
  }).next

  assert.equal(level.damaged, 3)
  assert.equal(level.quarantined, 1)
  assert.equal(calculateAvailableToSell(level), 4) // 10 - 2 - 3 - 1
})

test('7. Partial purchase order deliveries transition PO to partially_received then received', () => {
  assert.equal(
    computePoStatusFromItems([
      { qtyOrdered: 10, qtyReceived: 0 },
      { qtyOrdered: 5, qtyReceived: 0 },
    ]),
    'submitted'
  )
  assert.equal(
    computePoStatusFromItems([
      { qtyOrdered: 10, qtyReceived: 4 },
      { qtyOrdered: 5, qtyReceived: 0 },
    ]),
    'partially_received'
  )
  assert.equal(
    computePoStatusFromItems([
      { qtyOrdered: 10, qtyReceived: 10 },
      { qtyOrdered: 5, qtyReceived: 5 },
    ]),
    'received'
  )
})

test('8. Stocktake discrepancy adjustment and reorder intelligence', () => {
  const initial = makeLevel({ onHand: 5 })
  const counted = 3
  const delta = counted - initial.onHand
  const { next, movement } = applyStockAdjustment(initial, {
    movementType: 'stocktake_adjustment',
    qtyDelta: delta,
    reason: 'Annual stocktake variance',
    referenceType: 'stocktake',
    referenceId: 'st-1',
  })
  assert.equal(next.onHand, 3)
  assert.equal(movement.qtyChange, -2)

  assert.equal(
    calculateSuggestedReorderQty({
      available: 1,
      incoming: 0,
      reorderPoint: 2,
      reorderQuantity: 5,
    }),
    6
  )

  const forecast = estimateDemandForecast({
    unitsSoldLast30Days: 15,
    available: 10,
    leadTimeDays: 7,
  })
  assert.equal(forecast.dailyVelocityEstimate, 0.5)
  assert.equal(forecast.estimatedDaysOfCover, 20)
  assert.match(forecast.assumptions, /Estimate/)
})

test('9. Customer returns support restock, damaged, and quarantined dispositions', () => {
  const base = makeLevel({ onHand: 5, damaged: 0, quarantined: 0 })
  const restocked = processCustomerReturn(base, 1, 'restock', 'ret-1')
  assert.equal(restocked.next.onHand, 6)
  assert.equal(restocked.movement.movementType, 'customer_return')

  const damaged = processCustomerReturn(base, 1, 'damaged', 'ret-2')
  assert.equal(damaged.next.damaged, 1)
  assert.equal(damaged.movement.movementType, 'damaged')

  const quarantined = processCustomerReturn(base, 1, 'quarantined', 'ret-3')
  assert.equal(quarantined.next.quarantined, 1)
  assert.equal(quarantined.movement.movementType, 'quarantined')
})

test('10. RBAC & MFA enforcement for inventory and supplier operations', () => {
  const invManager = SYSTEM_ROLES.inventory_manager.permissions
  const marketing = SYSTEM_ROLES.marketing_seo_manager.permissions

  assert.equal(hasPermission(invManager, 'inventory:adjust'), true)
  assert.equal(hasPermission(invManager, 'suppliers:write'), true)
  assert.equal(hasPermission(invManager, 'orders:refund'), false)

  assert.equal(hasPermission(marketing, 'inventory:adjust'), false)
  assert.equal(hasPermission(marketing, 'suppliers:write'), false)

  assert.equal(requiresMfaForRoles(['inventory_manager']), true)
  assert.equal(requiresMfaForRoles(['fulfilment_staff']), true)
})
