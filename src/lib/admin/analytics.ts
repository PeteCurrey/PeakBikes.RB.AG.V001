import { roundGbp } from './orders.ts'

export interface BiOrderRecord {
  status: string
  paymentStatus: string
  subtotalGbp: number
  discountTotalGbp: number
  shippingTotalGbp: number
  vatTotalGbp: number
  totalGbp: number
  confirmedPaidGbp?: number
  refundedTotalGbp: number
  items: {
    qtyOrdered: number
    qtyReturned?: number
    unitCostGbp: number | null
  }[]
}

export interface ExecutiveFinancialReconciliation {
  orderCount: number
  averageOrderValueGbp: number
  grossSalesGbp: number
  discountsGbp: number
  shippingCollectedGbp: number
  vatCollectedGbp: number
  refundsIssuedGbp: number
  netRevenueExVatGbp: number
  knownCogsGbp: number
  returnedCogsCreditGbp: number
  netCogsGbp: number
  grossMarginGbp: number
  grossMarginPercent: number | null
  itemsMissingCostCount: number
}

/**
 * Explicit Financial Definitions (PROMPT 008):
 * - Source of truth: confirmed `order_payments` (`succeeded`) & confirmed `order_refunds` (`succeeded`).
 * - Gross Sales: sum of confirmed captured order totals (VAT-inclusive, after discounts).
 * - Net Revenue (ex. VAT): Gross Sales - Confirmed Refunds - VAT Collected.
 * - Net COGS: Historical `unit_cost_gbp * qty_ordered` minus `unit_cost_gbp * qty_returned` for restocked returns.
 * - Gross Margin (never called Gross Sales): Net Revenue (ex. VAT) - Net COGS.
 */
export function reconcileExecutiveFinancials(
  orders: BiOrderRecord[]
): ExecutiveFinancialReconciliation {
  const validOrders = orders.filter(
    (o) =>
      o.status !== 'cancelled' &&
      o.status !== 'pending_payment' &&
      ['paid', 'partially_refunded', 'refunded'].includes(o.paymentStatus)
  )

  let grossSales = 0
  let discounts = 0
  let shipping = 0
  let vat = 0
  let refunds = 0
  let knownCogs = 0
  let returnedCogsCredit = 0
  let missingCostCount = 0

  for (const o of validOrders) {
    const captured = o.confirmedPaidGbp !== undefined ? o.confirmedPaidGbp : o.totalGbp
    grossSales = roundGbp(grossSales + captured)
    discounts = roundGbp(discounts + o.discountTotalGbp)
    shipping = roundGbp(shipping + o.shippingTotalGbp)
    vat = roundGbp(vat + o.vatTotalGbp)
    refunds = roundGbp(refunds + o.refundedTotalGbp)

    for (const item of o.items) {
      if (item.unitCostGbp === null || item.unitCostGbp === undefined) {
        missingCostCount += item.qtyOrdered
      } else {
        knownCogs = roundGbp(knownCogs + item.unitCostGbp * item.qtyOrdered)
        if (item.qtyReturned && item.qtyReturned > 0) {
          returnedCogsCredit = roundGbp(returnedCogsCredit + item.unitCostGbp * item.qtyReturned)
        }
      }
    }
  }

  const netCogs = roundGbp(Math.max(0, knownCogs - returnedCogsCredit))
  const netRevenueExVat = roundGbp(Math.max(0, grossSales - refunds - vat))
  const grossMarginGbp = roundGbp(netRevenueExVat - netCogs)
  const grossMarginPercent =
    netRevenueExVat > 0 ? Math.round((grossMarginGbp / netRevenueExVat) * 1000) / 10 : null
  const averageOrderValueGbp =
    validOrders.length > 0 ? roundGbp(grossSales / validOrders.length) : 0

  return {
    orderCount: validOrders.length,
    averageOrderValueGbp,
    grossSalesGbp: grossSales,
    discountsGbp: discounts,
    shippingCollectedGbp: shipping,
    vatCollectedGbp: vat,
    refundsIssuedGbp: refunds,
    netRevenueExVatGbp: netRevenueExVat,
    knownCogsGbp: knownCogs,
    returnedCogsCreditGbp: returnedCogsCredit,
    netCogsGbp: netCogs,
    grossMarginGbp,
    grossMarginPercent,
    itemsMissingCostCount: missingCostCount,
  }
}

export function calculatePeriodDeltaPercent(current: number, previous: number): number | null {
  if (previous <= 0) return null
  return Math.round(((current - previous) / previous) * 1000) / 10
}
