import { z } from 'zod'

export const DISCOUNT_TYPES = [
  'percentage',
  'fixed_gbp',
  'free_shipping',
  'multi_buy',
  'bundle',
] as const
export type DiscountType = (typeof DISCOUNT_TYPES)[number]

export const DISCOUNT_SCOPES = [
  'basket',
  'product',
  'brand',
  'category',
  'customer_voucher',
] as const

export const CUSTOMER_SEGMENTS = [
  'all',
  'first_time',
  'repeat',
  'high_value',
  'specific_customer',
] as const

export const AUTOMATION_TRIGGERS = [
  'abandoned_basket',
  'back_in_stock',
  'post_purchase',
  'review_request',
  'customer_reactivation',
  'promotional_campaign',
] as const

export const discountSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .transform((s) => s.toUpperCase()),
  title: z.string().trim().min(2).max(160),
  discountType: z.enum(DISCOUNT_TYPES),
  scope: z.enum(DISCOUNT_SCOPES).default('basket'),
  value: z.coerce.number().min(0),
  minOrderGbp: z.coerce.number().min(0).default(0),
  maxUses: z.coerce.number().int().positive().nullable().optional(),
  perCustomerLimit: z.coerce.number().int().positive().nullable().optional(),
  isStackable: z.boolean().default(false),
  customerSegment: z.enum(CUSTOMER_SEGMENTS).default('all'),
  allowedCustomerEmails: z.array(z.string().email()).default([]),
  targetIds: z.array(z.string()).default([]),
  excludedProductIds: z.array(z.string()).default([]),
  excludedCategoryIds: z.array(z.string()).default([]),
  startsAt: z.string().nullable().optional(),
  endsAt: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
})

export const campaignSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(2).max(160),
  channel: z.enum(['onsite', 'email', 'social', 'ppc', 'affiliate']).default('onsite'),
  status: z.enum(['draft', 'scheduled', 'active', 'ended', 'paused']).default('draft'),
  budgetGbp: z.coerce.number().min(0).nullable().optional(),
  landingPageId: z.string().uuid().nullable().optional(),
  productIds: z.array(z.string()).default([]),
  categoryIds: z.array(z.string()).default([]),
  startsAt: z.string().nullable().optional(),
  endsAt: z.string().nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
})

export interface BasketLineForDiscount {
  productId: string
  categoryId?: string | null
  brandId?: string | null
  unitPriceGbp: number
  qty: number
}

export interface DiscountRule {
  id: string
  code: string
  discountType: DiscountType
  scope?: (typeof DISCOUNT_SCOPES)[number]
  value: number
  minOrderGbp: number
  maxUses: number | null
  usesCount: number
  perCustomerLimit?: number | null
  customerUsesCount?: number
  isStackable?: boolean
  customerSegment?: (typeof CUSTOMER_SEGMENTS)[number]
  allowedCustomerEmails?: string[]
  targetIds?: string[]
  excludedProductIds?: string[]
  excludedCategoryIds?: string[]
  startsAt?: string | null
  endsAt?: string | null
  isActive: boolean
}

export function evaluateDiscountEligibility(params: {
  rule: DiscountRule
  lines: BasketLineForDiscount[]
  customerEmail?: string
  customerOrderCount?: number
  customerLifetimeSpendGbp?: number
  now?: Date
}): { valid: boolean; discountAmountGbp: number; freeShipping: boolean; reason?: string } {
  const { rule, lines } = params
  const now = params.now ?? new Date()

  if (!rule.isActive) {
    return { valid: false, discountAmountGbp: 0, freeShipping: false, reason: 'Discount code is inactive.' }
  }
  if (rule.startsAt && new Date(rule.startsAt) > now) {
    return { valid: false, discountAmountGbp: 0, freeShipping: false, reason: 'Discount is not yet active.' }
  }
  if (rule.endsAt && new Date(rule.endsAt) < now) {
    return { valid: false, discountAmountGbp: 0, freeShipping: false, reason: 'Discount code has expired.' }
  }
  if (rule.maxUses !== null && rule.usesCount >= rule.maxUses) {
    return { valid: false, discountAmountGbp: 0, freeShipping: false, reason: 'Discount usage limit reached.' }
  }
  if (
    rule.perCustomerLimit !== null &&
    rule.perCustomerLimit !== undefined &&
    (rule.customerUsesCount ?? 0) >= rule.perCustomerLimit
  ) {
    return { valid: false, discountAmountGbp: 0, freeShipping: false, reason: 'Per-customer usage limit reached.' }
  }

  // Customer segment targeting
  const seg = rule.customerSegment ?? 'all'
  const emailLower = params.customerEmail?.trim().toLowerCase()
  if (seg === 'first_time' && (params.customerOrderCount ?? 0) > 0) {
    return { valid: false, discountAmountGbp: 0, freeShipping: false, reason: 'Valid for first-time customers only.' }
  }
  if (seg === 'repeat' && (params.customerOrderCount ?? 0) < 1) {
    return { valid: false, discountAmountGbp: 0, freeShipping: false, reason: 'Valid for repeat customers only.' }
  }
  if (seg === 'high_value' && (params.customerLifetimeSpendGbp ?? 0) < 2000) {
    return { valid: false, discountAmountGbp: 0, freeShipping: false, reason: 'Valid for high-value customers (£2,000+).' }
  }
  if (
    seg === 'specific_customer' &&
    (!emailLower || !(rule.allowedCustomerEmails ?? []).map((e) => e.toLowerCase()).includes(emailLower))
  ) {
    return { valid: false, discountAmountGbp: 0, freeShipping: false, reason: 'Voucher not valid for this account.' }
  }

  // Eligible lines after product/category exclusions & scope targeting
  const eligibleLines = lines.filter((line) => {
    if ((rule.excludedProductIds ?? []).includes(line.productId)) return false
    if (line.categoryId && (rule.excludedCategoryIds ?? []).includes(line.categoryId)) return false
    if (rule.scope === 'product' && rule.targetIds?.length) {
      return rule.targetIds.includes(line.productId)
    }
    if (rule.scope === 'category' && rule.targetIds?.length) {
      return Boolean(line.categoryId && rule.targetIds.includes(line.categoryId))
    }
    if (rule.scope === 'brand' && rule.targetIds?.length) {
      return Boolean(line.brandId && rule.targetIds.includes(line.brandId))
    }
    return true
  })

  if (eligibleLines.length === 0) {
    return { valid: false, discountAmountGbp: 0, freeShipping: false, reason: 'No eligible items in basket.' }
  }

  const eligibleSubtotal = eligibleLines.reduce((s, l) => s + l.unitPriceGbp * l.qty, 0)
  const totalQty = eligibleLines.reduce((s, l) => s + l.qty, 0)

  if (eligibleSubtotal < rule.minOrderGbp) {
    return {
      valid: false,
      discountAmountGbp: 0,
      freeShipping: false,
      reason: `Minimum spend of £${rule.minOrderGbp.toFixed(2)} required.`,
    }
  }

  if (rule.discountType === 'free_shipping') {
    return { valid: true, discountAmountGbp: 0, freeShipping: true }
  }

  if (rule.discountType === 'multi_buy' && totalQty < 2) {
    return { valid: false, discountAmountGbp: 0, freeShipping: false, reason: 'Multi-buy requires 2+ eligible items.' }
  }

  const rawDiscount =
    rule.discountType === 'percentage' || rule.discountType === 'multi_buy' || rule.discountType === 'bundle'
      ? (eligibleSubtotal * Math.min(100, rule.value)) / 100
      : Math.min(eligibleSubtotal, rule.value)

  return {
    valid: true,
    discountAmountGbp: Math.round((rawDiscount + Number.EPSILON) * 100) / 100,
    freeShipping: false,
  }
}

export function applyStackableDiscounts(
  rules: DiscountRule[],
  lines: BasketLineForDiscount[],
  context: {
    customerEmail?: string
    customerOrderCount?: number
    customerLifetimeSpendGbp?: number
    now?: Date
  }
): { totalDiscountGbp: number; freeShipping: boolean; appliedCodes: string[] } {
  const basketSubtotal = lines.reduce((s, l) => s + l.unitPriceGbp * l.qty, 0)
  let totalDiscount = 0
  let freeShipping = false
  const appliedCodes: string[] = []

  for (const rule of rules) {
    if (appliedCodes.length > 0 && !rule.isStackable) {
      continue
    }
    const res = evaluateDiscountEligibility({ rule, lines, ...context })
    if (!res.valid) continue

    totalDiscount = Math.min(basketSubtotal, totalDiscount + res.discountAmountGbp)
    if (res.freeShipping) freeShipping = true
    appliedCodes.push(rule.code)
    if (!rule.isStackable) break
  }

  return {
    totalDiscountGbp: Math.round((totalDiscount + Number.EPSILON) * 100) / 100,
    freeShipping,
    appliedCodes,
  }
}

export function canSendAutomationMessage(params: {
  requiresMarketingConsent: boolean
  customerMarketingOptIn: boolean
}): boolean {
  if (!params.requiresMarketingConsent) return true
  return params.customerMarketingOptIn === true
}

export function resolveCampaignEffectiveStatus(campaign: {
  status: 'draft' | 'scheduled' | 'active' | 'ended' | 'paused'
  startsAt?: string | null
  endsAt?: string | null
  now?: Date
}): 'draft' | 'scheduled' | 'active' | 'ended' | 'paused' {
  const now = campaign.now ?? new Date()
  if (campaign.status === 'scheduled' && campaign.startsAt && new Date(campaign.startsAt) <= now) {
    if (campaign.endsAt && new Date(campaign.endsAt) < now) return 'ended'
    return 'active'
  }
  if (campaign.status === 'active' && campaign.endsAt && new Date(campaign.endsAt) < now) {
    return 'ended'
  }
  return campaign.status
}
