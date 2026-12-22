import { NextResponse } from 'next/server'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { getCustomerSessionContext } from '@/lib/customer/auth'
import { createSupabaseServiceClient, isSupabaseConfigured } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

/**
 * Server-verified VAT display permission check.
 * Public customers always receive canToggleVat: false (strictly VAT-inclusive).
 * Only authenticated active staff or trade customers receive canToggleVat: true.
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

    const custCtx = await getCustomerSessionContext().catch(() => null)
    if (custCtx?.status === 'authenticated' && custCtx.customer && isSupabaseConfigured()) {
      const db = createSupabaseServiceClient()
      if (db) {
        const { data: custRow } = await db
          .from('customers')
          .select('customer_type')
          .eq('id', custCtx.customer.id)
          .maybeSingle()

        const isTradeOrStaff = ['trade', 'staff'].includes(
          String(custRow?.customer_type || '').toLowerCase()
        )
        return NextResponse.json(
          {
            ok: true,
            role: isTradeOrStaff ? custRow?.customer_type : 'customer',
            canToggleVat: isTradeOrStaff,
            defaultMode: 'inc_vat',
          },
          { headers: { 'Cache-Control': 'private, no-store' } }
        )
      }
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
