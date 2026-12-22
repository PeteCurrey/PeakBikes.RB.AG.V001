export function roundGbp(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export type MemberPricingScopeType = 'all' | 'category' | 'brand' | 'product' | 'variant'
export type MemberPricingDiscountType = 'percentage' | 'fixed_gbp'

export interface MemberPricingRuleInput {
  id: string
  name: string
  scopeType: MemberPricingScopeType
  scopeId?: string | null
  targetIds?: string[]
  discountType: MemberPricingDiscountType
  discountValue: number
  minMarginPct: number
  allowMissingCost: boolean
  maxDiscountGbp?: number | null
  excludedProductIds?: string[]
  excludedCategoryIds?: string[]
  excludedBrandIds?: string[]
  startsAt?: string | null
  endsAt?: string | null
  isActive: boolean
}

export interface MemberPricingLineInput {
  productId: string
  variantId: string
  categoryId?: string | null
  brandId?: string | null
  unitPriceGbp: number
  costPriceGbp?: number | null
  taxRatePct?: number
  quantity: number
  promoDiscountPerUnitGbp?: number
  isStaffOrTradeOverride?: boolean
}

export interface MemberPricingEvaluation {
  eligible: boolean
  appliedRuleId: string | null
  appliedRuleName: string | null
  baseUnitPriceGbp: number
  memberUnitPriceGbp: number
  memberSavingsPerUnitGbp: number
  totalMemberSavingsGbp: number
  effectiveDiscountSource: 'member_pricing' | 'promo_code' | 'staff_or_trade' | 'standard'
  rejectedReason?:
    | 'entitlement_inactive'
    | 'no_matching_rule'
    | 'missing_cost'
    | 'margin_floor_blocked'
    | 'non_stackable_promo_better'
    | 'staff_or_trade_active'
}

function isWithinDateWindow(
  startsAt: string | null | undefined,
  endsAt: string | null | undefined,
  now: Date
): boolean {
  const nowMs = now.getTime()
  if (startsAt) {
    const startMs = new Date(startsAt).getTime()
    if (!Number.isNaN(startMs) && nowMs < startMs) return false
  }
  if (endsAt) {
    const endMs = new Date(endsAt).getTime()
    if (!Number.isNaN(endMs) && nowMs > endMs) return false
  }
  return true
}

function ruleMatchesLine(rule: MemberPricingRuleInput, line: MemberPricingLineInput): boolean {
  if (rule.excludedProductIds?.includes(line.productId)) return false
  if (line.categoryId && rule.excludedCategoryIds?.includes(line.categoryId)) return false
  if (line.brandId && rule.excludedBrandIds?.includes(line.brandId)) return false

  const matchId = (candidate: string | null | undefined) => {
    if (!candidate) return false
    if (rule.scopeId && rule.scopeId === candidate) return true
    if (rule.targetIds && rule.targetIds.includes(candidate)) return true
    return false
  }

  switch (rule.scopeType) {
    case 'all':
      return true
    case 'category':
      return matchId(line.categoryId)
    case 'brand':
      return matchId(line.brandId)
    case 'product':
      return matchId(line.productId)
    case 'variant':
      return matchId(line.variantId)
    default:
      return false
  }
}

function scopeSpecificity(scopeType: MemberPricingScopeType): number {
  switch (scopeType) {
    case 'variant':
      return 5
    case 'product':
      return 4
    case 'brand':
      return 3
    case 'category':
      return 2
    case 'all':
      return 1
    default:
      return 0
  }
}

/**
 * Evaluates Peak Club Plus member pricing for a single order line.
 * - Never stacks with staff/trade overrides or promotional discounts (best permitted offer wins).
 * - Enforces server-side minimum net margin floor against internal cost price.
 * - Never exposes cost price or margin percentages in the returned result.
 */
export function evaluateMemberProductPrice(
  line: MemberPricingLineInput,
  rules: MemberPricingRuleInput[],
  hasEntitlement: boolean,
  now: Date = new Date()
): MemberPricingEvaluation {
  const baseUnitPriceGbp = roundGbp(Math.max(0, line.unitPriceGbp))
  const qty = Math.max(0, Math.floor(line.quantity))
  const promoPerUnit = roundGbp(Math.max(0, line.promoDiscountPerUnitGbp ?? 0))

  if (line.isStaffOrTradeOverride) {
    return {
      eligible: false,
      appliedRuleId: null,
      appliedRuleName: null,
      baseUnitPriceGbp,
      memberUnitPriceGbp: baseUnitPriceGbp,
      memberSavingsPerUnitGbp: 0,
      totalMemberSavingsGbp: 0,
      effectiveDiscountSource: 'staff_or_trade',
      rejectedReason: 'staff_or_trade_active',
    }
  }

  if (!hasEntitlement) {
    return {
      eligible: false,
      appliedRuleId: null,
      appliedRuleName: null,
      baseUnitPriceGbp,
      memberUnitPriceGbp: baseUnitPriceGbp,
      memberSavingsPerUnitGbp: 0,
      totalMemberSavingsGbp: 0,
      effectiveDiscountSource: promoPerUnit > 0 ? 'promo_code' : 'standard',
      rejectedReason: 'entitlement_inactive',
    }
  }

  const matchingRules = rules
    .filter((r) => r.isActive && isWithinDateWindow(r.startsAt, r.endsAt, now) && ruleMatchesLine(r, line))
    .sort((a, b) => scopeSpecificity(b.scopeType) - scopeSpecificity(a.scopeType))

  if (matchingRules.length === 0) {
    return {
      eligible: false,
      appliedRuleId: null,
      appliedRuleName: null,
      baseUnitPriceGbp,
      memberUnitPriceGbp: baseUnitPriceGbp,
      memberSavingsPerUnitGbp: 0,
      totalMemberSavingsGbp: 0,
      effectiveDiscountSource: promoPerUnit > 0 ? 'promo_code' : 'standard',
      rejectedReason: 'no_matching_rule',
    }
  }

  const taxRate = line.taxRatePct ?? 20
  const vatDivisor = 1 + Math.max(0, taxRate) / 100

  let bestCandidate: {
    rule: MemberPricingRuleInput
    memberUnitPriceGbp: number
    savingsPerUnitGbp: number
  } | null = null
  let lastRejection: MemberPricingEvaluation['rejectedReason'] = 'no_matching_rule'

  for (const rule of matchingRules) {
    const hasCost =
      typeof line.costPriceGbp === 'number' &&
      Number.isFinite(line.costPriceGbp) &&
      line.costPriceGbp >= 0

    if (!hasCost && !rule.allowMissingCost) {
      lastRejection = 'missing_cost'
      continue
    }

    let rawDiscount =
      rule.discountType === 'percentage'
        ? baseUnitPriceGbp * (Math.max(0, rule.discountValue) / 100)
        : Math.max(0, rule.discountValue)

    if (typeof rule.maxDiscountGbp === 'number' && rule.maxDiscountGbp >= 0) {
      rawDiscount = Math.min(rawDiscount, rule.maxDiscountGbp)
    }

    let candidatePrice = roundGbp(Math.max(0, baseUnitPriceGbp - rawDiscount))

    if (hasCost) {
      const cost = line.costPriceGbp as number
      const minMarginFraction = Math.max(0, Math.min(99, rule.minMarginPct)) / 100
      // Net price must satisfy: (netPrice - cost) / netPrice >= minMarginFraction
      // => netPrice * (1 - minMarginFraction) >= cost => minNetPrice = cost / (1 - minMarginFraction)
      const minNetPrice = cost / (1 - minMarginFraction)
      const minIncVatPrice = roundGbp(minNetPrice * vatDivisor)

      if (candidatePrice < minIncVatPrice) {
        // Clamp up to floor if base price is above floor; otherwise block
        if (baseUnitPriceGbp <= minIncVatPrice) {
          lastRejection = 'margin_floor_blocked'
          continue
        }
        candidatePrice = minIncVatPrice
      }
    }

    const savingsPerUnit = roundGbp(Math.max(0, baseUnitPriceGbp - candidatePrice))
    if (savingsPerUnit <= 0) {
      lastRejection = 'margin_floor_blocked'
      continue
    }

    if (!bestCandidate || savingsPerUnit > bestCandidate.savingsPerUnitGbp) {
      bestCandidate = {
        rule,
        memberUnitPriceGbp: candidatePrice,
        savingsPerUnitGbp: savingsPerUnit,
      }
    }
  }

  if (!bestCandidate) {
    return {
      eligible: false,
      appliedRuleId: null,
      appliedRuleName: null,
      baseUnitPriceGbp,
      memberUnitPriceGbp: baseUnitPriceGbp,
      memberSavingsPerUnitGbp: 0,
      totalMemberSavingsGbp: 0,
      effectiveDiscountSource: promoPerUnit > 0 ? 'promo_code' : 'standard',
      rejectedReason: lastRejection,
    }
  }

  // Non-stacking: best permitted offer wins
  if (promoPerUnit >= bestCandidate.savingsPerUnitGbp) {
    return {
      eligible: false,
      appliedRuleId: null,
      appliedRuleName: null,
      baseUnitPriceGbp,
      memberUnitPriceGbp: baseUnitPriceGbp,
      memberSavingsPerUnitGbp: 0,
      totalMemberSavingsGbp: 0,
      effectiveDiscountSource: 'promo_code',
      rejectedReason: 'non_stackable_promo_better',
    }
  }

  return {
    eligible: true,
    appliedRuleId: bestCandidate.rule.id,
    appliedRuleName: bestCandidate.rule.name,
    baseUnitPriceGbp,
    memberUnitPriceGbp: bestCandidate.memberUnitPriceGbp,
    memberSavingsPerUnitGbp: bestCandidate.savingsPerUnitGbp,
    totalMemberSavingsGbp: roundGbp(bestCandidate.savingsPerUnitGbp * qty),
    effectiveDiscountSource: 'member_pricing',
  }
}

export interface EnhancedDeliveryPolicyInput {
  id: string
  name: string
  standardFreeThresholdGbp: number
  plusFreeThresholdGbp: number
  standardShippingFeeGbp: number
  plusShippingFeeGbp: number
  maxSubsidyGbp?: number | null
  excludedShippingClasses?: string[]
  excludedProductIds?: string[]
  excludedCategoryIds?: string[]
  excludedPostcodes?: string[]
  startsAt?: string | null
  endsAt?: string | null
  isActive: boolean
}

export interface EnhancedDeliveryLineInput {
  productId: string
  categoryId?: string | null
  shippingClass?: string | null
  lineTotalGbp: number
}

export interface EnhancedDeliveryEvaluation {
  eligible: boolean
  appliedPolicyId: string | null
  appliedPolicyName: string | null
  qualifiesForPlusFree: boolean
  shippingFeeGbp: number
  deliverySavingsGbp: number
  remainingToPlusFreeGbp: number
  exclusionReason?:
    | 'entitlement_inactive'
    | 'policy_inactive'
    | 'excluded_shipping_class'
    | 'excluded_product'
    | 'excluded_category'
    | 'excluded_postcode'
    | 'below_threshold'
}

function normalizePostcode(postcode: string | null | undefined): string {
  return (postcode ?? '').trim().toUpperCase().replace(/\s+/g, '')
}

export function evaluateEnhancedDelivery(
  lines: EnhancedDeliveryLineInput[],
  postcode: string | null | undefined,
  policy: EnhancedDeliveryPolicyInput | null | undefined,
  hasEntitlement: boolean,
  standardShippingCostGbp: number,
  now: Date = new Date()
): EnhancedDeliveryEvaluation {
  const baseShipping = roundGbp(Math.max(0, standardShippingCostGbp))
  const subtotalGbp = roundGbp(lines.reduce((sum, l) => sum + Math.max(0, l.lineTotalGbp), 0))

  if (!hasEntitlement) {
    return {
      eligible: false,
      appliedPolicyId: null,
      appliedPolicyName: null,
      qualifiesForPlusFree: false,
      shippingFeeGbp: baseShipping,
      deliverySavingsGbp: 0,
      remainingToPlusFreeGbp: 0,
      exclusionReason: 'entitlement_inactive',
    }
  }

  if (!policy || !policy.isActive || !isWithinDateWindow(policy.startsAt, policy.endsAt, now)) {
    return {
      eligible: false,
      appliedPolicyId: null,
      appliedPolicyName: null,
      qualifiesForPlusFree: false,
      shippingFeeGbp: baseShipping,
      deliverySavingsGbp: 0,
      remainingToPlusFreeGbp: 0,
      exclusionReason: 'policy_inactive',
    }
  }

  const normalizedPc = normalizePostcode(postcode)
  if (
    normalizedPc &&
    policy.excludedPostcodes?.some((prefix) => {
      const normPrefix = normalizePostcode(prefix)
      return normPrefix.length > 0 && normalizedPc.startsWith(normPrefix)
    })
  ) {
    return {
      eligible: false,
      appliedPolicyId: policy.id,
      appliedPolicyName: policy.name,
      qualifiesForPlusFree: false,
      shippingFeeGbp: baseShipping,
      deliverySavingsGbp: 0,
      remainingToPlusFreeGbp: 0,
      exclusionReason: 'excluded_postcode',
    }
  }

  for (const line of lines) {
    if (
      line.shippingClass &&
      policy.excludedShippingClasses?.includes(line.shippingClass)
    ) {
      return {
        eligible: false,
        appliedPolicyId: policy.id,
        appliedPolicyName: policy.name,
        qualifiesForPlusFree: false,
        shippingFeeGbp: baseShipping,
        deliverySavingsGbp: 0,
        remainingToPlusFreeGbp: 0,
        exclusionReason: 'excluded_shipping_class',
      }
    }
    if (policy.excludedProductIds?.includes(line.productId)) {
      return {
        eligible: false,
        appliedPolicyId: policy.id,
        appliedPolicyName: policy.name,
        qualifiesForPlusFree: false,
        shippingFeeGbp: baseShipping,
        deliverySavingsGbp: 0,
        remainingToPlusFreeGbp: 0,
        exclusionReason: 'excluded_product',
      }
    }
    if (line.categoryId && policy.excludedCategoryIds?.includes(line.categoryId)) {
      return {
        eligible: false,
        appliedPolicyId: policy.id,
        appliedPolicyName: policy.name,
        qualifiesForPlusFree: false,
        shippingFeeGbp: baseShipping,
        deliverySavingsGbp: 0,
        remainingToPlusFreeGbp: 0,
        exclusionReason: 'excluded_category',
      }
    }
  }

  const remaining = roundGbp(Math.max(0, policy.plusFreeThresholdGbp - subtotalGbp))
  if (subtotalGbp < policy.plusFreeThresholdGbp) {
    return {
      eligible: true,
      appliedPolicyId: policy.id,
      appliedPolicyName: policy.name,
      qualifiesForPlusFree: false,
      shippingFeeGbp: baseShipping,
      deliverySavingsGbp: 0,
      remainingToPlusFreeGbp: remaining,
      exclusionReason: 'below_threshold',
    }
  }

  const targetShippingFee = roundGbp(Math.max(0, policy.plusShippingFeeGbp))
  let rawSavings = roundGbp(Math.max(0, baseShipping - targetShippingFee))
  if (typeof policy.maxSubsidyGbp === 'number' && policy.maxSubsidyGbp >= 0) {
    rawSavings = roundGbp(Math.min(rawSavings, policy.maxSubsidyGbp))
  }
  const finalShippingFee = roundGbp(Math.max(0, baseShipping - rawSavings))

  return {
    eligible: true,
    appliedPolicyId: policy.id,
    appliedPolicyName: policy.name,
    qualifiesForPlusFree: true,
    shippingFeeGbp: finalShippingFee,
    deliverySavingsGbp: rawSavings,
    remainingToPlusFreeGbp: 0,
  }
}

export interface SupportSlaConfigInput {
  tier: 'free' | 'plus'
  firstResponseTargetHours: number
  resolutionTargetHours: number
  defaultPriority: 'normal' | 'high' | 'urgent'
  isActive: boolean
}

export interface SupportTicketClassification {
  membershipTier: 'free' | 'plus'
  isPriorityClub: boolean
  priority: 'low' | 'normal' | 'high' | 'urgent'
  slaTargetHours: number
  resolutionTargetHours: number
}

const VALID_PRIORITIES = new Set(['low', 'normal', 'high', 'urgent'])

export function classifyPrioritySupportTicket(
  hasPrioritySupportEntitlement: boolean,
  requestedPriority: string | null | undefined,
  configs: SupportSlaConfigInput[]
): SupportTicketClassification {
  const freeConfig = configs.find((c) => c.tier === 'free') ?? {
    tier: 'free' as const,
    firstResponseTargetHours: 48,
    resolutionTargetHours: 120,
    defaultPriority: 'normal' as const,
    isActive: true,
  }
  const plusConfig = configs.find((c) => c.tier === 'plus')

  const requested =
    requestedPriority && VALID_PRIORITIES.has(requestedPriority)
      ? (requestedPriority as 'low' | 'normal' | 'high' | 'urgent')
      : 'normal'

  if (hasPrioritySupportEntitlement && plusConfig && plusConfig.isActive) {
    const elevatedPriority =
      requested === 'urgent' ? 'urgent' : plusConfig.defaultPriority === 'urgent' ? 'urgent' : 'high'
    return {
      membershipTier: 'plus',
      isPriorityClub: true,
      priority: elevatedPriority,
      slaTargetHours: plusConfig.firstResponseTargetHours,
      resolutionTargetHours: plusConfig.resolutionTargetHours,
    }
  }

  return {
    membershipTier: 'free',
    isPriorityClub: false,
    priority: requested,
    slaTargetHours: freeConfig.firstResponseTargetHours,
    resolutionTargetHours: freeConfig.resolutionTargetHours,
  }
}

export function computeSlaMet(
  createdAt: string,
  firstRespondedAt: string | null | undefined,
  slaTargetHours: number | null | undefined
): boolean | null {
  if (!firstRespondedAt || typeof slaTargetHours !== 'number' || slaTargetHours <= 0) {
    return null
  }
  const createdMs = new Date(createdAt).getTime()
  const respondedMs = new Date(firstRespondedAt).getTime()
  if (Number.isNaN(createdMs) || Number.isNaN(respondedMs)) {
    return null
  }
  return respondedMs - createdMs <= slaTargetHours * 3600 * 1000
}
