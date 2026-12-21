import { NextResponse } from 'next/server'
import { createSupabaseServerClient, createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'

export async function POST() {
  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 })
  }

  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  if (aalData?.currentLevel !== 'aal2') {
    return NextResponse.json(
      { ok: false, error: 'MFA verification (aal2) not yet satisfied.' },
      { status: 403 }
    )
  }

  const service = createSupabaseServiceClient()
  if (service) {
    await service
      .from('admin_users')
      .update({
        mfa_enrolled_at: new Date().toISOString(),
        last_login_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email ?? 'unknown',
      action: 'auth.mfa_verified',
      entityType: 'admin_user',
      entityId: user.id,
      afterData: { aal: 'aal2' },
    })
  }

  return NextResponse.json({ ok: true, aal: 'aal2' })
}
