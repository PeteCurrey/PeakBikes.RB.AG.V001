import test from 'node:test'
import assert from 'node:assert/strict'
import {
  classifyPrioritySupportTicket,
  computeSlaMet,
  evaluateEnhancedDelivery,
  evaluateMemberProductPrice,
  type EnhancedDeliveryPolicyInput,
  type MemberPricingRuleInput,
  type SupportSlaConfigInput,
} from '../../customer/benefits-rules.ts'

const BASE_RULE: MemberPricingRuleInput = {
  id: 'rule-1',
  name: 'Plus 10% Parts',
  scopeType: 'all',
  discountType: 'percentage',
  discountValue: 10,
  minMarginPct: 15,
  allowMissingCost: false,
  maxDiscountGbp: 50,
  isActive: true,
}

test('member pricing: inactive entitlement returns standard price', () => {
  const res = evaluateMemberProductPrice(
    {
      productId: 'p1',
      variantId: 'v1',
      unitPriceGbp: 120,
      costPriceGbp: 60,
      quantity: 2,
    },
    [BASE_RULE],
    false
  )
  assert.equal(res.eligible, false)
  assert.equal(res.memberUnitPriceGbp, 120)
  assert.equal(res.totalMemberSavingsGbp, 0)
  assert.equal(res.rejectedReason, 'entitlement_inactive')
})

test('member pricing: applies 10% VAT-inclusive discount when margin floor is satisfied', () => {
  // £120 inc 20% VAT = £100 net. Cost £60 => 40% margin.
  // 10% off £120 = £108 inc VAT (£90 net, cost £60 => 33.3% margin >= 15%).
  const res = evaluateMemberProductPrice(
    {
      productId: 'p1',
      variantId: 'v1',
      unitPriceGbp: 120,
      costPriceGbp: 60,
      taxRatePct: 20,
      quantity: 2,
    },
    [BASE_RULE],
    true
  )
  assert.equal(res.eligible, true)
  assert.equal(res.memberUnitPriceGbp, 108)
  assert.equal(res.memberSavingsPerUnitGbp, 12)
  assert.equal(res.totalMemberSavingsGbp, 24)
  assert.equal(res.effectiveDiscountSource, 'member_pricing')
})

test('member pricing: clamps discount to preserve minimum net margin floor', () => {
  // Cost £85, minMarginPct 15% => minNet = 85 / 0.85 = £100 => minIncVat = £120.
  // Base price £130 inc VAT. 10% off would be £117 (< £120), so it clamps to £120.
  const res = evaluateMemberProductPrice(
    {
      productId: 'p1',
      variantId: 'v1',
      unitPriceGbp: 130,
      costPriceGbp: 85,
      taxRatePct: 20,
      quantity: 1,
    },
    [BASE_RULE],
    true
  )
  assert.equal(res.eligible, true)
  assert.equal(res.memberUnitPriceGbp, 120)
  assert.equal(res.memberSavingsPerUnitGbp, 10)
})

test('member pricing: blocks discount when missing cost and allowMissingCost is false', () => {
  const res = evaluateMemberProductPrice(
    {
      productId: 'p1',
      variantId: 'v1',
      unitPriceGbp: 120,
      costPriceGbp: null,
      quantity: 1,
    },
    [BASE_RULE],
    true
  )
  assert.equal(res.eligible, false)
  assert.equal(res.rejectedReason, 'missing_cost')
})

test('member pricing: non-stacking best-offer wins against promo code and staff override', () => {
  const promoWins = evaluateMemberProductPrice(
    {
      productId: 'p1',
      variantId: 'v1',
      unitPriceGbp: 120,
      costPriceGbp: 50,
      quantity: 1,
      promoDiscountPerUnitGbp: 20, // £20 > £12 member discount
    },
    [BASE_RULE],
    true
  )
  assert.equal(promoWins.eligible, false)
  assert.equal(promoWins.effectiveDiscountSource, 'promo_code')
  assert.equal(promoWins.rejectedReason, 'non_stackable_promo_better')

  const staffOverride = evaluateMemberProductPrice(
    {
      productId: 'p1',
      variantId: 'v1',
      unitPriceGbp: 120,
      costPriceGbp: 50,
      quantity: 1,
      isStaffOrTradeOverride: true,
    },
    [BASE_RULE],
    true
  )
  assert.equal(staffOverride.eligible, false)
  assert.equal(staffOverride.effectiveDiscountSource, 'staff_or_trade')
})

const DELIVERY_POLICY: EnhancedDeliveryPolicyInput = {
  id: 'del-1',
  name: 'Plus Free from £25',
  standardFreeThresholdGbp: 50,
  plusFreeThresholdGbp: 25,
  standardShippingFeeGbp: 4.99,
  plusShippingFeeGbp: 0,
  maxSubsidyGbp: 4.99,
  excludedShippingClasses: ['bike_freight', 'oversized'],
  excludedPostcodes: ['HS', 'ZE'],
  isActive: true,
}

test('enhanced delivery: qualifies at £30 subtotal for Plus member and waives £4.99 shipping', () => {
  const res = evaluateEnhancedDelivery(
    [{ productId: 'p1', shippingClass: 'standard', lineTotalGbp: 30 }],
    'S41 7JD',
    DELIVERY_POLICY,
    true,
    4.99
  )
  assert.equal(res.qualifiesForPlusFree, true)
  assert.equal(res.shippingFeeGbp, 0)
  assert.equal(res.deliverySavingsGbp, 4.99)
})

test('enhanced delivery: rejects excluded bike_freight shipping class and excluded postcodes', () => {
  const bikeFreight = evaluateEnhancedDelivery(
    [{ productId: 'p1', shippingClass: 'bike_freight', lineTotalGbp: 1200 }],
    'S41 7JD',
    DELIVERY_POLICY,
    true,
    29.99
  )
  assert.equal(bikeFreight.qualifiesForPlusFree, false)
  assert.equal(bikeFreight.exclusionReason, 'excluded_shipping_class')
  assert.equal(bikeFreight.shippingFeeGbp, 29.99)

  const remotePostcode = evaluateEnhancedDelivery(
    [{ productId: 'p1', shippingClass: 'standard', lineTotalGbp: 30 }],
    'HS1 2AB',
    DELIVERY_POLICY,
    true,
    4.99
  )
  assert.equal(remotePostcode.qualifiesForPlusFree, false)
  assert.equal(remotePostcode.exclusionReason, 'excluded_postcode')
})

test('priority support: classifies Plus vs Free tickets and computes SLA compliance', () => {
  const configs: SupportSlaConfigInput[] = [
    { tier: 'free', firstResponseTargetHours: 48, resolutionTargetHours: 120, defaultPriority: 'normal', isActive: true },
    { tier: 'plus', firstResponseTargetHours: 12, resolutionTargetHours: 48, defaultPriority: 'high', isActive: true },
  ]

  const plusTicket = classifyPrioritySupportTicket(true, 'normal', configs)
  assert.equal(plusTicket.membershipTier, 'plus')
  assert.equal(plusTicket.isPriorityClub, true)
  assert.equal(plusTicket.priority, 'high')
  assert.equal(plusTicket.slaTargetHours, 12)

  const freeTicket = classifyPrioritySupportTicket(false, 'normal', configs)
  assert.equal(freeTicket.membershipTier, 'free')
  assert.equal(freeTicket.isPriorityClub, false)
  assert.equal(freeTicket.slaTargetHours, 48)

  assert.equal(
    computeSlaMet('2026-12-21T10:00:00.000Z', '2026-12-21T18:00:00.000Z', 12),
    true
  )
  assert.equal(
    computeSlaMet('2026-12-21T10:00:00.000Z', '2026-12-22T02:00:00.000Z', 12),
    false
  )
})
