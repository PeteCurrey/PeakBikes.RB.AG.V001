import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyStockAdjustment,
  calculateAvailableToSell,
  processCustomerReturn,
  releaseStock,
  reserveStock,
  type StockLevelState,
} from '../inventory.ts'
import {
  calculateOrderTotals,
  computeOrderStatusAfterFulfilment,
  computePaymentStatusAfterRefund,
} from '../orders.ts'
import { reconcileExecutiveFinancials } from '../analytics.ts'
import { evaluateDiscountEligibility } from '../marketing.ts'
import { buildEnquiryCustomerDefaults, validateLeadTransition } from '../crm.ts'

test('E2E Commerce Lifecycle: Enquiry -> Lead -> Checkout -> Payment -> Partial Fulfilment -> Return/Refund -> BI Reconciliation', () => {
  // 1. Customer & Lead creation from enquiry (no auto marketing consent)
  const customer = buildEnquiryCustomerDefaults('alex.rider@peakbikes.co.uk', 'Alex Rider')
  assert.equal(customer.marketingOptIn, false)
  assert.doesNotThrow(() =>
    validateLeadTransition({ nextStatus: 'won', wonLostReason: 'Converted to online order' })
  )

  // 2. Inventory & Variant setup (2 units on hand)
  let stock: StockLevelState = {
    variantId: 'var-enduro-m',
    locationId: 'main-warehouse',
    onHand: 2,
    reserved: 0,
    incoming: 0,
    damaged: 0,
    quarantined: 0,
    reorderPoint: 1,
    reorderQuantity: 3,
  }

  // 3. Discount eligibility (10% off)
  const disc = evaluateDiscountEligibility({
    rule: {
      id: 'd1',
      code: 'PEAK10',
      discountType: 'percentage',
      value: 10,
      minOrderGbp: 100,
      maxUses: 10,
      usesCount: 0,
      isActive: true,
    },
    lines: [{ productId: 'p1', unitPriceGbp: 1200, qty: 1 }],
  })
  assert.equal(disc.valid, true)
  assert.equal(disc.discountAmountGbp, 120)

  // 4. Checkout: calculate totals & reserve stock atomically
  const totals = calculateOrderTotals([
    { unitPriceGbp: 1200, qty: 1, taxRate: 0.2, discountGbp: disc.discountAmountGbp },
  ])
  assert.equal(totals.totalGbp, 1080)
  assert.equal(totals.vatTotalGbp, 180)

  stock = reserveStock(stock, 1, 'ord-e2e-1').next
  assert.equal(stock.reserved, 1)
  assert.equal(calculateAvailableToSell(stock), 1)

  // 5. Partial & Full Fulfilment
  assert.equal(
    computeOrderStatusAfterFulfilment([{ qtyOrdered: 1, qtyFulfilled: 1 }]),
    'fulfilled'
  )
  stock = releaseStock(stock, 1, 'ord-e2e-1').next
  stock = applyStockAdjustment(stock, {
    movementType: 'stock_correction',
    qtyDelta: -1,
    reason: 'Dispatched ord-e2e-1',
    referenceType: 'order',
    referenceId: 'ord-e2e-1',
  }).next
  assert.equal(stock.onHand, 1)
  assert.equal(stock.reserved, 0)

  // 6. Customer return (physical item received back + flagged damaged -> excluded from available_to_sell) + Partial Refund
  stock = processCustomerReturn(stock, 1, 'restock', 'ret-e2e-1-recv').next
  stock = processCustomerReturn(stock, 1, 'damaged', 'ret-e2e-1-dmg').next
  assert.equal(stock.onHand, 2)
  assert.equal(stock.damaged, 1)
  assert.equal(calculateAvailableToSell(stock), 1)

  const refundState = computePaymentStatusAfterRefund({
    orderTotalGbp: 1080,
    alreadyRefundedGbp: 0,
    newRefundGbp: 500,
  })
  assert.equal(refundState.nextPaymentStatus, 'partially_refunded')

  // 7. BI Financial Reconciliation matches all transactions
  const bi = reconcileExecutiveFinancials([
    {
      status: 'partially_refunded',
      paymentStatus: 'partially_refunded',
      subtotalGbp: 1200,
      discountTotalGbp: 120,
      shippingTotalGbp: 0,
      vatTotalGbp: 180,
      totalGbp: 1080,
      confirmedPaidGbp: 1080,
      refundedTotalGbp: 500,
      items: [{ qtyOrdered: 1, qtyReturned: 0, unitCostGbp: 600 }],
    },
  ])
  assert.equal(bi.grossSalesGbp, 1080)
  assert.equal(bi.refundsIssuedGbp, 500)
  assert.equal(bi.vatCollectedGbp, 180)
  assert.equal(bi.netRevenueExVatGbp, 400) // 1080 - 500 - 180
})
