import { createSupabaseServiceClient } from '@/lib/supabase/server'
import {
  classifyPrioritySupportTicket,
  evaluateEnhancedDelivery,
  evaluateMemberProductPrice,
  type EnhancedDeliveryPolicyInput,
  type MemberPricingRuleInput,
  type SupportSlaConfigInput,
} from '@/lib/customer/benefits-rules'
import type { CustomerEntitlementContext } from '@/lib/customer/entitlements'
import type { EntitlementKey } from '@/lib/customer/entitlement-rules'

export {
  evaluateMemberProductPrice,
  evaluateEnhancedDelivery,
  classifyPrioritySupportTicket,
  computeSlaMet,
} from '@/lib/customer/benefits-rules'

export interface BenefitsConfigBundle {
  pricingRules: MemberPricingRuleInput[]
  deliveryPolicy: EnhancedDeliveryPolicyInput | null
  slaConfigs: SupportSlaConfigInput[]
  entitlementFlags: Record<string, boolean>
}

export async function loadActiveBenefitsConfig(): Promise<BenefitsConfigBundle> {
  const db = createSupabaseServiceClient()
  if (!db) {
    return {
      pricingRules: [],
      deliveryPolicy: null,
      slaConfigs: [],
      entitlementFlags: {},
    }
  }

  const [rulesRes, deliveryRes, slaRes, entRes] = await Promise.all([
    db
      .from('member_pricing_rules')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    db
      .from('member_delivery_policies')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    db.from('support_sla_config').select('*'),
    db.from('membership_entitlements').select('key, is_feature_enabled'),
  ])

  const pricingRules: MemberPricingRuleInput[] = (rulesRes.data ?? []).map((r: any) => ({
    id: r.id,
    name: r.name,
    scopeType: r.scope ?? 'all',
    targetIds: Array.isArray(r.target_ids) ? r.target_ids : [],
    discountType: r.discount_type ?? 'percentage',
    discountValue: Number(r.discount_value ?? 0),
    minMarginPct: Number(r.min_margin_pct ?? 15),
    allowMissingCost: Boolean(r.allow_missing_cost),
    maxDiscountGbp: r.max_discount_gbp !== null && r.max_discount_gbp !== undefined ? Number(r.max_discount_gbp) : null,
    excludedProductIds: Array.isArray(r.excluded_product_ids) ? r.excluded_product_ids : [],
    excludedCategoryIds: Array.isArray(r.excluded_category_ids) ? r.excluded_category_ids : [],
    excludedBrandIds: Array.isArray(r.excluded_brand_ids) ? r.excluded_brand_ids : [],
    startsAt: r.starts_at ?? null,
    endsAt: r.ends_at ?? null,
    isActive: Boolean(r.is_active),
  }))

  const d = deliveryRes.data as any
  const deliveryPolicy: EnhancedDeliveryPolicyInput | null = d
    ? {
        id: d.id,
        name: d.name,
        standardFreeThresholdGbp: Number(d.standard_free_threshold_gbp ?? 50),
        plusFreeThresholdGbp: Number(d.plus_free_threshold_gbp ?? 25),
        standardShippingFeeGbp: Number(d.base_shipping_gbp ?? 4.99),
        plusShippingFeeGbp: 0,
        maxSubsidyGbp: d.max_subsidy_gbp !== null && d.max_subsidy_gbp !== undefined ? Number(d.max_subsidy_gbp) : null,
        excludedShippingClasses: Array.isArray(d.excluded_shipping_classes) ? d.excluded_shipping_classes : [],
        excludedProductIds: Array.isArray(d.excluded_product_ids) ? d.excluded_product_ids : [],
        excludedCategoryIds: Array.isArray(d.excluded_category_ids) ? d.excluded_category_ids : [],
        excludedPostcodes: Array.isArray(d.excluded_postcodes) ? d.excluded_postcodes : [],
        startsAt: d.starts_at ?? null,
        endsAt: d.ends_at ?? null,
        isActive: Boolean(d.is_active),
      }
    : null

  const slaConfigs: SupportSlaConfigInput[] = (slaRes.data ?? []).map((s: any) => ({
    tier: s.membership_tier === 'plus' ? 'plus' : 'free',
    firstResponseTargetHours: Number(s.first_response_target_hours ?? 48),
    resolutionTargetHours: Number(s.resolution_target_hours ?? 120),
    defaultPriority: s.membership_tier === 'plus' ? 'high' : 'normal',
    isActive: Boolean(s.is_active),
  }))

  const entitlementFlags: Record<string, boolean> = {}
  for (const row of entRes.data ?? []) {
    entitlementFlags[(row as any).key] = Boolean((row as any).is_feature_enabled)
  }

  return {
    pricingRules,
    deliveryPolicy,
    slaConfigs,
    entitlementFlags,
  }
}

export function hasCustomerBenefitEntitlement(
  ctx: CustomerEntitlementContext | null | undefined,
  key: EntitlementKey
): boolean {
  if (!ctx || !ctx.access.hasPlusAccess) return false
  return ctx.enabledEntitlements.includes(key)
}

export async function recordMemberBenefitUsage(params: {
  customerId: string
  subscriptionId?: string | null
  orderId?: string | null
  ticketId?: string | null
  benefitKey: 'member_product_pricing' | 'enhanced_delivery' | 'priority_support'
  discountGbp?: number
  shippingSubsidyGbp?: number
  metadata?: Record<string, unknown>
}) {
  const db = createSupabaseServiceClient()
  if (!db) return

  await db.from('member_benefit_usages').insert({
    customer_id: params.customerId,
    subscription_id: params.subscriptionId ?? null,
    order_id: params.orderId ?? null,
    ticket_id: params.ticketId ?? null,
    benefit_key: params.benefitKey,
    discount_gbp: params.discountGbp ?? 0,
    shipping_subsidy_gbp: params.shippingSubsidyGbp ?? 0,
    metadata: params.metadata ?? {},
  })
}

export async function getCustomerBenefitsSummary(customerId: string) {
  const db = createSupabaseServiceClient()
  if (!db) {
    return { totalDiscountSavedGbp: 0, totalShippingSavedGbp: 0, totalSavedGbp: 0, usageCount: 0 }
  }

  const { data } = await db
    .from('member_benefit_usages')
    .select('discount_gbp, shipping_subsidy_gbp')
    .eq('customer_id', customerId)

  let totalDiscountSavedGbp = 0
  let totalShippingSavedGbp = 0
  for (const row of data ?? []) {
    totalDiscountSavedGbp += Number((row as any).discount_gbp ?? 0)
    totalShippingSavedGbp += Number((row as any).shipping_subsidy_gbp ?? 0)
  }

  return {
    totalDiscountSavedGbp: Math.round(totalDiscountSavedGbp * 100) / 100,
    totalShippingSavedGbp: Math.round(totalShippingSavedGbp * 100) / 100,
    totalSavedGbp: Math.round((totalDiscountSavedGbp + totalShippingSavedGbp) * 100) / 100,
    usageCount: (data ?? []).length,
  }
}
