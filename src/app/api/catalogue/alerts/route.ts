import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getClientIp, isRateLimited } from '@/lib/rate-limit'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const schema = z.object({ variantId: z.string().uuid(), email: z.string().trim().toLowerCase().email().max(200), consent: z.literal(true) })

/** One email when this size or colour can be bought again, then the address is deleted. */
export async function POST(req: Request) {
  const db = createSupabaseServiceClient()
  if (!db) return NextResponse.json({ ok: false, error: 'This is not available at the moment.' }, { status: 503 })
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'Enter your email address and tick the box.' }, { status: 400 })
  if (await isRateLimited(db, 'stock_alert', getClientIp(req), 10, 3600)) {
    return NextResponse.json({ ok: false, error: 'Too many requests. Please try again later.' }, { status: 429 })
  }
  const { error } = await db.from('back_in_stock_subscriptions').upsert(
    { variant_id: parsed.data.variantId, email: parsed.data.email, consented_at: new Date().toISOString(), notified_at: null },
    { onConflict: 'variant_id,email' }
  )
  if (error) return NextResponse.json({ ok: false, error: 'We could not save that. Please try again.' }, { status: 400 })
  return NextResponse.json({ ok: true })
}
