import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { recordAuditLog } from '@/lib/admin/audit'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const patchSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('toggle_entitlement'),
    key: z.enum(['member_product_pricing', 'enhanced_delivery', 'priority_support']),
    isFeatureEnabled: z.boolean(),
  }),
  z.object({
    action: z.literal('update_pricing_rule'),
    id: z.string().uuid(),
    discountValue: z.number().min(0).max(50),
    minMarginPct: z.number().min(0).max(95),
    maxDiscountGbp: z.number().min(0).nullable(),
    allowMissingCost: z.boolean(),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal('update_delivery_policy'),
    id: z.string().uuid(),
    standardFreeThresholdGbp: z.number().min(0),
    plusFreeThresholdGbp: z.number().min(0),
    maxSubsidyGbp: z.number().min(0).nullable(),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal('update_sla_config'),
    membershipTier: z.enum(['free', 'plus']),
    firstResponseTargetHours: z.number().int().min(1).max(720),
    resolutionTargetHours: z.number().int().min(1).max(2160),
    isActive: z.boolean(),
  }),
])

export async function GET() {
  try {
    await requireAdminSession('customers:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const [entRes, rulesRes, deliveryRes, slaRes, usageRes] = await Promise.all([
      db
        .from('membership_entitlements')
        .select('key, name, description, is_feature_enabled')
        .in('key', ['member_product_pricing', 'enhanced_delivery', 'priority_support'])
        .order('key'),
      db.from('member_pricing_rules').select('*').order('created_at', { ascending: false }),
      db.from('member_delivery_policies').select('*').order('created_at', { ascending: false }),
      db.from('support_sla_config').select('*').order('membership_tier'),
      db.from('member_benefit_usages').select('benefit_key, discount_gbp, shipping_subsidy_gbp'),
    ])

    let totalDiscountGbp = 0
    let totalShippingSubsidyGbp = 0
    let priorityTicketsCount = 0
    for (const u of usageRes.data ?? []) {
      totalDiscountGbp += Number((u as any).discount_gbp ?? 0)
      totalShippingSubsidyGbp += Number((u as any).shipping_subsidy_gbp ?? 0)
      if ((u as any).benefit_key === 'priority_support') priorityTicketsCount += 1
    }

    return NextResponse.json({
      ok: true,
      entitlements: entRes.data ?? [],
      pricingRules: rulesRes.data ?? [],
      deliveryPolicies: deliveryRes.data ?? [],
      slaConfigs: slaRes.data ?? [],
      usageStats: {
        totalDiscountGbp: Math.round(totalDiscountGbp * 100) / 100,
        totalShippingSubsidyGbp: Math.round(totalShippingSubsidyGbp * 100) / 100,
        priorityTicketsCount,
        totalUsages: (usageRes.data ?? []).length,
      },
    })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load Peak Club benefits.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('settings:manage')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const parsed = patchSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Invalid benefits configuration payload.', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const payload = parsed.data
    const nowIso = new Date().toISOString()

    if (payload.action === 'toggle_entitlement') {
      const { error } = await db
        .from('membership_entitlements')
        .update({ is_feature_enabled: payload.isFeatureEnabled })
        .eq('key', payload.key)
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: 'peak_club.entitlement_toggled',
        entityType: 'membership_entitlement',
        entityId: payload.key,
        afterData: { is_feature_enabled: payload.isFeatureEnabled },
      })
    } else if (payload.action === 'update_pricing_rule') {
      const { error } = await db
        .from('member_pricing_rules')
        .update({
          discount_value: payload.discountValue,
          min_margin_pct: payload.minMarginPct,
          max_discount_gbp: payload.maxDiscountGbp,
          allow_missing_cost: payload.allowMissingCost,
          is_active: payload.isActive,
          updated_by: profile.id,
          updated_at: nowIso,
        })
        .eq('id', payload.id)
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: 'peak_club.pricing_rule_updated',
        entityType: 'member_pricing_rule',
        entityId: payload.id,
        afterData: payload,
      })
    } else if (payload.action === 'update_delivery_policy') {
      const { error } = await db
        .from('member_delivery_policies')
        .update({
          standard_free_threshold_gbp: payload.standardFreeThresholdGbp,
          plus_free_threshold_gbp: payload.plusFreeThresholdGbp,
          max_subsidy_gbp: payload.maxSubsidyGbp,
          is_active: payload.isActive,
          updated_by: profile.id,
          updated_at: nowIso,
        })
        .eq('id', payload.id)
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: 'peak_club.delivery_policy_updated',
        entityType: 'member_delivery_policy',
        entityId: payload.id,
        afterData: payload,
      })
    } else if (payload.action === 'update_sla_config') {
      const { error } = await db
        .from('support_sla_config')
        .update({
          first_response_target_hours: payload.firstResponseTargetHours,
          resolution_target_hours: payload.resolutionTargetHours,
          is_active: payload.isActive,
          updated_at: nowIso,
        })
        .eq('membership_tier', payload.membershipTier)
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: 'peak_club.support_sla_updated',
        entityType: 'support_sla_config',
        entityId: payload.membershipTier,
        afterData: payload,
      })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update Peak Club benefits.' }, { status: 500 })
  }
}
