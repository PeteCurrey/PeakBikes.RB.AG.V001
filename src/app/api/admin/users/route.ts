import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'

const updateUserSchema = z.object({
  targetUserId: z.string().uuid(),
  roleSlug: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
  mfaRequiredOverride: z.boolean().nullable().optional(),
  resetMfaFactors: z.boolean().optional(),
  reason: z.string().min(3).max(300).optional(),
})

export async function GET() {
  try {
    await requireAdminSession('users:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: users, error } = await db
      .from('admin_users')
      .select(
        `
        id,
        email,
        full_name,
        is_active,
        mfa_required_override,
        mfa_enrolled_at,
        last_login_at,
        created_at,
        admin_user_roles!admin_user_roles_admin_user_id_fkey (
          roles ( slug, name, mfa_required )
        )
      `
      )
      .order('created_at', { ascending: true })

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true, users: users ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load users.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('users:manage')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const parsed = updateUserSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Invalid request payload.', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { targetUserId, roleSlug, isActive, mfaRequiredOverride, resetMfaFactors, reason } =
      parsed.data

    const { data: beforeUser } = await db
      .from('admin_users')
      .select('id, email, is_active, mfa_required_override, mfa_enrolled_at')
      .eq('id', targetUserId)
      .single()

    if (!beforeUser) {
      return NextResponse.json({ ok: false, error: 'User not found.' }, { status: 404 })
    }

    if (typeof isActive === 'boolean' || mfaRequiredOverride !== undefined) {
      const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
      if (typeof isActive === 'boolean') updates.is_active = isActive
      if (mfaRequiredOverride !== undefined) updates.mfa_required_override = mfaRequiredOverride

      const { error } = await db.from('admin_users').update(updates).eq('id', targetUserId)
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    if (roleSlug) {
      const { data: roleRow } = await db
        .from('roles')
        .select('id, slug, mfa_required')
        .eq('slug', roleSlug)
        .single()

      if (!roleRow) {
        return NextResponse.json({ ok: false, error: `Unknown role: ${roleSlug}` }, { status: 400 })
      }

      await db.from('admin_user_roles').delete().eq('admin_user_id', targetUserId)
      await db.from('admin_user_roles').insert({
        admin_user_id: targetUserId,
        role_id: roleRow.id,
        assigned_by: profile.id,
      })
    }

    if (resetMfaFactors) {
      const { data: factors } = await db.auth.admin.mfa.listFactors({ userId: targetUserId })
      for (const factor of factors?.factors ?? []) {
        await db.auth.admin.mfa.deleteFactor({ userId: targetUserId, id: factor.id })
      }
      await db
        .from('admin_users')
        .update({ mfa_enrolled_at: null, updated_at: new Date().toISOString() })
        .eq('id', targetUserId)

      await db.from('admin_mfa_recovery_events').insert({
        target_user_id: targetUserId,
        performed_by: profile.id,
        event_type: 'factor_reset',
        reason: reason ?? 'Lost device / administrator MFA reset',
      })
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: resetMfaFactors
        ? 'user.mfa_reset'
        : roleSlug
          ? 'user.role_updated'
          : 'user.updated',
      entityType: 'admin_user',
      entityId: targetUserId,
      beforeData: beforeUser,
      afterData: { roleSlug, isActive, mfaRequiredOverride, resetMfaFactors, reason },
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to update user.' }, { status: 500 })
  }
}
