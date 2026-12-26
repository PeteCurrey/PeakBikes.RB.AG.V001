import { NextResponse } from 'next/server'
import { isMobileServiceLive, isWorkshopBookingOpen } from '@/config/facts'
import { getClientIp, isRateLimited } from '@/lib/rate-limit'
import { savePhoto } from '@/lib/services/photos'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  const db = createSupabaseServiceClient()
  if (!db) return NextResponse.json({ ok: false, error: 'Photos cannot be added at the moment.' }, { status: 503 })
  if (!isWorkshopBookingOpen() && !isMobileServiceLive()) {
    return NextResponse.json({ ok: false, error: 'Online booking is not open yet.' }, { status: 409 })
  }
  if (await isRateLimited(db, 'booking_photo', getClientIp(req), 20, 3600)) {
    return NextResponse.json({ ok: false, error: 'Too many photos. Please try again later.' }, { status: 429 })
  }
  const form = await req.formData().catch(() => null)
  const saved = await savePhoto(db, form?.get('photo'))
  if ('error' in saved) return NextResponse.json({ ok: false, error: saved.error }, { status: 400 })
  return NextResponse.json({ ok: true, path: saved.path }, { status: 201 })
}
