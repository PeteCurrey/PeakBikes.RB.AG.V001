import { NextResponse } from 'next/server'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'

/**
 * Releases expired pending_payment reservations independently of customer return.
 * Callable via scheduled cron (CRON_SECRET header) or verified admin (orders:fulfil).
 */
export async function POST(req: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim()
  const authHeader = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim()

  const authorizedByCron = Boolean(cronSecret && authHeader && cronSecret === authHeader)
  if (!authorizedByCron) {
    try {
      await requireAdminSession('orders:fulfil')
    } catch (err) {
      if (err instanceof AdminAuthorizationError) {
        return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
      }
      return NextResponse.json({ ok: false, error: 'Unauthorized.' }, { status: 401 })
    }
  }

  const db = createSupabaseServiceClient()
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
  }

  const { data: releasedCount, error } = await db.rpc('release_expired_order_reservations', {
    p_limit: 100,
  })

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, releasedCount: Number(releasedCount ?? 0) })
}
