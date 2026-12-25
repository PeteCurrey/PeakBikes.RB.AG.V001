import { NextResponse } from 'next/server'
import { getAdminSessionContext } from '@/lib/admin/auth'

export const dynamic = 'force-dynamic'

/**
 * Server-verified VAT display permission check.
 * Public customers always receive canToggleVat: false (strictly VAT-inclusive).
 * Only signed-in, active staff receive canToggleVat: true.
 */
export async function GET() {
  try {
    const adminCtx = await getAdminSessionContext().catch(() => null)
    if (adminCtx?.status === 'authenticated' && adminCtx.profile?.isActive) {
      return NextResponse.json(
        { ok: true, role: 'staff', canToggleVat: true, defaultMode: 'inc_vat' },
        { headers: { 'Cache-Control': 'private, no-store' } }
      )
    }

    return NextResponse.json(
      { ok: true, role: 'public', canToggleVat: false, defaultMode: 'inc_vat' },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch {
    return NextResponse.json(
      { ok: true, role: 'public', canToggleVat: false, defaultMode: 'inc_vat' },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  }
}
