import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'

const RuleUpdateSchema = z.object({
  ruleKey: z.string().trim().min(2).max(80),
  description: z.string().trim().min(5).max(500),
  isActive: z.boolean(),
})

export async function GET() {
  try {
    await requireAdminSession('settings:read')
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, rules: [] })
    }
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: true, rules: [] })
    }
    const { data, error } = await db
      .from('ai_compatibility_rules')
      .select('id, rule_key, dimension, description, is_active, updated_at')
      .order('rule_key')

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
    return NextResponse.json({ ok: true, rules: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load compatibility rules.' }, { status: 500 })
  }
}

export async function PUT(req: Request) {
  try {
    const { profile } = await requireAdminSession('settings:manage')
    const parsed = RuleUpdateSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid compatibility rule payload.' }, { status: 400 })
    }
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: before } = await db
      .from('ai_compatibility_rules')
      .select('*')
      .eq('rule_key', parsed.data.ruleKey)
      .maybeSingle()

    const { data: updated, error } = await db
      .from('ai_compatibility_rules')
      .update({
        description: parsed.data.description,
        is_active: parsed.data.isActive,
        updated_by: profile.id,
        updated_at: new Date().toISOString(),
      })
      .eq('rule_key', parsed.data.ruleKey)
      .select('*')
      .single()

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'ai.compatibility_rule.updated',
      entityType: 'ai_compatibility_rules',
      entityId: parsed.data.ruleKey,
      beforeData: before,
      afterData: updated,
    })

    return NextResponse.json({ ok: true, rule: updated })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update compatibility rule.' }, { status: 500 })
  }
}

const RuleCreateSchema = z.object({
  ruleKey: z.string().trim().min(2).max(80),
  dimension: z.string().trim().min(2).max(60),
  description: z.string().trim().min(5).max(500),
})

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('settings:manage')
    const parsed = RuleCreateSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid compatibility rule payload.' }, { status: 400 })
    }
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    // New rules always start inactive (is_active: false) until explicitly approved by an authorised admin
    const { data: created, error } = await db
      .from('ai_compatibility_rules')
      .insert({
        rule_key: parsed.data.ruleKey,
        dimension: parsed.data.dimension,
        description: parsed.data.description,
        is_active: false,
        updated_by: profile.id,
      })
      .select('*')
      .single()

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'ai.compatibility_rule.created_pending_approval',
      entityType: 'ai_compatibility_rules',
      entityId: parsed.data.ruleKey,
      afterData: created,
    })

    return NextResponse.json({ ok: true, rule: created }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to create compatibility rule.' }, { status: 500 })
  }
}
