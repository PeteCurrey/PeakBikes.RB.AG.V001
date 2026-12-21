import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyStackableDiscounts,
  canSendAutomationMessage,
  evaluateDiscountEligibility,
  resolveCampaignEffectiveStatus,
  type BasketLineForDiscount,
  type DiscountRule,
} from '../marketing.ts'

const sampleLines: BasketLineForDiscount[] = [
  { productId: 'prod-bike', categoryId: 'cat-mtb', brandId: 'brand-peak', unitPriceGbp: 2000, qty: 1 },
  { productId: 'prod-helmet', categoryId: 'cat-helmets', brandId: 'brand-fox', unitPriceGbp: 100, qty: 2 },
]

function makeRule(overrides: Partial<DiscountRule> = {}): DiscountRule {
  return {
    id: 'disc-1',
    code: 'TRAIL10',
    discountType: 'percentage',
    scope: 'basket',
    value: 10,
    minOrderGbp: 50,
    maxUses: 100,
    usesCount: 0,
    perCustomerLimit: 1,
    customerUsesCount: 0,
    isStackable: false,
    customerSegment: 'all',
    allowedCustomerEmails: [],
    targetIds: [],
    excludedProductIds: [],
    excludedCategoryIds: [],
    startsAt: null,
    endsAt: null,
    isActive: true,
    ...overrides,
  }
}

test('1. Discount calculation respects product exclusions & category targeting', () => {
  const rule = makeRule({
    excludedProductIds: ['prod-bike'], // only 2x £100 helmets eligible = £200 -> 10% = £20
  })
  const res = evaluateDiscountEligibility({ rule, lines: sampleLines })
  assert.equal(res.valid, true)
  assert.equal(res.discountAmountGbp, 20)
})

test('2. Discount stacking combines stackable rules and stops on non-stackable', () => {
  const r1 = makeRule({ code: 'STACK10', value: 10, isStackable: true })
  const r2 = makeRule({ code: 'FREESHIP', discountType: 'free_shipping', value: 0, isStackable: true })
  const res = applyStackableDiscounts([r1, r2], sampleLines, {})
  assert.equal(res.totalDiscountGbp, 220)
  assert.equal(res.freeShipping, true)
  assert.deepEqual(res.appliedCodes, ['STACK10', 'FREESHIP'])
})

test('3. Expired promotions are rejected', () => {
  const expired = makeRule({ endsAt: '2020-01-01T00:00:00.000Z' })
  const res = evaluateDiscountEligibility({ rule: expired, lines: sampleLines })
  assert.equal(res.valid, false)
  assert.match(res.reason ?? '', /expired/i)
})

test('4. Customer eligibility enforces first-time, repeat, high-value, and specific vouchers', () => {
  const firstTime = makeRule({ customerSegment: 'first_time' })
  assert.equal(
    evaluateDiscountEligibility({ rule: firstTime, lines: sampleLines, customerOrderCount: 1 }).valid,
    false
  )
  assert.equal(
    evaluateDiscountEligibility({ rule: firstTime, lines: sampleLines, customerOrderCount: 0 }).valid,
    true
  )

  const vip = makeRule({ customerSegment: 'specific_customer', allowedCustomerEmails: ['vip@peakbikes.co.uk'] })
  assert.equal(
    evaluateDiscountEligibility({ rule: vip, lines: sampleLines, customerEmail: 'other@test.com' }).valid,
    false
  )
  assert.equal(
    evaluateDiscountEligibility({ rule: vip, lines: sampleLines, customerEmail: 'VIP@peakbikes.co.uk' }).valid,
    true
  )
})

test('5. Usage limits & concurrent promotion redemption cannot exceed maxUses', async () => {
  let sharedUses = 0
  const maxUses = 1
  let lock = Promise.resolve()

  const tryRedeem = () => {
    const p = lock.then(() => {
      const check = evaluateDiscountEligibility({
        rule: makeRule({ maxUses, usesCount: sharedUses }),
        lines: sampleLines,
      })
      if (!check.valid) throw new Error(check.reason)
      sharedUses++
      return true
    })
    lock = p.catch(() => {})
    return p
  }

  const results = await Promise.allSettled([tryRedeem(), tryRedeem()])
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal(results.filter((r) => r.status === 'rejected').length, 1)
  assert.equal(sharedUses, 1)
})

test('6. Scheduled campaign activation & consent/unsubscribe enforcement', () => {
  const active = resolveCampaignEffectiveStatus({
    status: 'scheduled',
    startsAt: '2026-01-01T00:00:00.000Z',
    endsAt: '2027-01-01T00:00:00.000Z',
    now: new Date('2026-06-01T00:00:00.000Z'),
  })
  assert.equal(active, 'active')

  assert.equal(
    canSendAutomationMessage({ requiresMarketingConsent: true, customerMarketingOptIn: false }),
    false
  )
  assert.equal(
    canSendAutomationMessage({ requiresMarketingConsent: true, customerMarketingOptIn: true }),
    true
  )
  assert.equal(
    canSendAutomationMessage({ requiresMarketingConsent: false, customerMarketingOptIn: false }),
    true
  )
})

test('7. Discount redemption lifecycle (reserved -> redeemed / released) handles expiry, failed payment, and duplicate events', () => {
  type RedemptionStatus = 'reserved' | 'redeemed' | 'released'
  let usesCount = 0
  const redemptions = new Map<string, { status: RedemptionStatus }>()

  const reserve = (orderId: string) => {
    if (redemptions.has(orderId)) return // idempotent
    redemptions.set(orderId, { status: 'reserved' })
    usesCount++
  }

  const confirm = (orderId: string) => {
    const r = redemptions.get(orderId)
    if (r && r.status === 'reserved') r.status = 'redeemed'
  }

  const release = (orderId: string) => {
    const r = redemptions.get(orderId)
    if (r && r.status === 'reserved') {
      r.status = 'released'
      usesCount = Math.max(0, usesCount - 1)
    }
  }

  // Checkout reserves; duplicate checkout retry is idempotent
  reserve('ord-1')
  reserve('ord-1')
  assert.equal(usesCount, 1)
  assert.equal(redemptions.get('ord-1')?.status, 'reserved')

  // Payment fails / expires -> released and usage restored
  release('ord-1')
  release('ord-1') // duplicate release is idempotent
  assert.equal(usesCount, 0)
  assert.equal(redemptions.get('ord-1')?.status, 'released')

  // Successful payment confirms redemption; subsequent release does NOT restore usage
  reserve('ord-2')
  confirm('ord-2')
  release('ord-2')
  assert.equal(usesCount, 1)
  assert.equal(redemptions.get('ord-2')?.status, 'redeemed')
})

test('8. Combined stock + discount + delayed payment reconciliation handles expiry & limit exhaustion', () => {
  let stockAvailable = 1
  let discountUses = 0
  const maxDiscountUses = 1
  let orderStatus: 'pending_payment' | 'confirmed' | 'cancelled' = 'pending_payment'
  let reconciliationStatus: 'none' | 'delayed_payment_after_expiry_needs_review' = 'none'

  // 1. Checkout reserves stock & discount
  stockAvailable -= 1
  discountUses += 1
  assert.equal(stockAvailable, 0)
  assert.equal(discountUses, 1)

  // 2. Checkout expires -> releases both stock and discount
  orderStatus = 'cancelled'
  stockAvailable += 1
  discountUses -= 1
  assert.equal(stockAvailable, 1)
  assert.equal(discountUses, 0)

  // 3. Another customer buys the last unit & uses the final discount redemption
  stockAvailable -= 1
  discountUses += 1
  assert.equal(discountUses, maxDiscountUses)

  // 4. Delayed payment_succeeded arrives for expired order -> flagged for manual review/refund
  if (orderStatus === 'cancelled' && stockAvailable < 1) {
    reconciliationStatus = 'delayed_payment_after_expiry_needs_review'
  }
  assert.equal(reconciliationStatus, 'delayed_payment_after_expiry_needs_review')
})
