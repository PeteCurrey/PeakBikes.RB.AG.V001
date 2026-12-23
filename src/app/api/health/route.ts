import { NextResponse } from 'next/server'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

/** For an uptime service: 200 when the site can read its database, 503 when it cannot. */
export async function GET() {
  const db = createSupabaseServiceClient()
  const check = db && (await db.from('products').select('id').limit(1).abortSignal(AbortSignal.timeout(5000)))
  const ok = Boolean(check && !check.error)
  return NextResponse.json({ ok }, { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } })
}
