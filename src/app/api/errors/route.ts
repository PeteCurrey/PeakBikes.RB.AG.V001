import { NextResponse } from 'next/server'
import { z } from 'zod'
import { reportError } from '@/lib/monitoring'
import { getClientIp, isRateLimited } from '@/lib/rate-limit'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const schema = z.object({ message: z.string().max(1000), area: z.enum(['shop', 'checkout', 'account', 'admin', 'site']), digest: z.string().max(60).optional() })

/** A page that failed in a customer's browser tells us here. */
export async function POST(request: Request) {
  const input = schema.safeParse(await request.json().catch(() => null))
  if (!input.success) return NextResponse.json({ ok: false }, { status: 400 })
  const db = createSupabaseServiceClient()
  if (db && (await isRateLimited(db, 'site-error', getClientIp(request), 10, 600))) return NextResponse.json({ ok: false }, { status: 429 })
  await reportError({ message: input.data.message, digest: input.data.digest?.replace(/[^\w@-]/g, ''), route: input.data.area, where: 'browser' })
  return NextResponse.json({ ok: true })
}
