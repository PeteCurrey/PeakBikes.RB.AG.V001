import test from 'node:test'
import assert from 'node:assert/strict'
import { calculatePeriodDeltaPercent, reconcileExecutiveFinancials } from '../analytics.ts'

test('1. Reconciles partial refunds, discounts, VAT, shipping, returns & COGS adjustments', () => {
  const summary = reconcileExecutiveFinancials([
    {
      status: 'fulfilled',
      paymentStatus: 'paid',
      subtotalGbp: 1200,
      discountTotalGbp: 120,
      shippingTotalGbp: 0,
      vatTotalGbp: 180,
      totalGbp: 1080,
      confirmedPaidGbp: 1080,
      refundedTotalGbp: 0,
      items: [{ qtyOrdered: 1, qtyReturned: 0, unitCostGbp: 600 }],
    },
    {
      status: 'partially_refunded',
      paymentStatus: 'partially_refunded',
      subtotalGbp: 120,
      discountTotalGbp: 0,
      shippingTotalGbp: 4.99,
      vatTotalGbp: 20,
      totalGbp: 124.99,
      confirmedPaidGbp: 124.99,
      refundedTotalGbp: 60,
      items: [{ qtyOrdered: 2, qtyReturned: 1, unitCostGbp: 30 }],
    },
    // Cancelled / unpaid excluded
    {
      status: 'cancelled',
      paymentStatus: 'failed',
      subtotalGbp: 500,
      discountTotalGbp: 0,
      shippingTotalGbp: 0,
      vatTotalGbp: 83.33,
      totalGbp: 500,
      refundedTotalGbp: 0,
      items: [{ qtyOrdered: 1, qtyReturned: 0, unitCostGbp: 250 }],
    },
  ])

  assert.equal(summary.orderCount, 2)
  assert.equal(summary.grossSalesGbp, 1204.99)
  assert.equal(summary.discountsGbp, 120)
  assert.equal(summary.shippingCollectedGbp, 4.99)
  assert.equal(summary.vatCollectedGbp, 200)
  assert.equal(summary.refundsIssuedGbp, 60)
  // Net Revenue ex VAT = 1204.99 - 60 - 200 = 944.99
  assert.equal(summary.netRevenueExVatGbp, 944.99)
  // Known COGS = 600 + 60 = 660; Returned COGS credit = 30 -> Net COGS = 630
  assert.equal(summary.knownCogsGbp, 660)
  assert.equal(summary.returnedCogsCreditGbp, 30)
  assert.equal(summary.netCogsGbp, 630)
  // Gross Margin = 944.99 - 630 = 314.99
  assert.equal(summary.grossMarginGbp, 314.99)
  assert.equal(summary.itemsMissingCostCount, 0)
})

test('2. Missing product costs are explicitly flagged without fabricating COGS', () => {
  const summary = reconcileExecutiveFinancials([
    {
      status: 'fulfilled',
      paymentStatus: 'paid',
      subtotalGbp: 120,
      discountTotalGbp: 0,
      shippingTotalGbp: 0,
      vatTotalGbp: 20,
      totalGbp: 120,
      refundedTotalGbp: 0,
      items: [{ qtyOrdered: 3, unitCostGbp: null }],
    },
  ])
  assert.equal(summary.knownCogsGbp, 0)
  assert.equal(summary.itemsMissingCostCount, 3)
})

test('3. Period-over-period delta calculation handles zero baseline cleanly', () => {
  assert.equal(calculatePeriodDeltaPercent(1500, 1000), 50)
  assert.equal(calculatePeriodDeltaPercent(500, 0), null)
})
