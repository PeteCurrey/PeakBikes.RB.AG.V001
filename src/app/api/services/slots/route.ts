import { NextResponse } from 'next/server'
import { isMobileServiceLive, isWorkshopBookingOpen } from '@/config/facts'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { getFreeSlots } from '@/lib/services/slots'
import { prepareWork } from '@/lib/services/work'

/** Free start times for the chosen jobs. `live: false` means the customer should ask for a date. */
export async function GET(req: Request) {
  const db = createSupabaseServiceClient()
  if (!db) return NextResponse.json({ ok: false, error: 'Bookings are not available at the moment.' }, { status: 503 })
  const params = new URL(req.url).searchParams
  const channel = params.get('channel') === 'mobile' ? 'mobile' : 'workshop'
  if (channel === 'mobile' && !isMobileServiceLive()) {
    return NextResponse.json({ ok: false, error: 'Mobile bookings are not open yet.' }, { status: 409 })
  }
  if (channel === 'workshop' && !isWorkshopBookingOpen()) {
    return NextResponse.json({ ok: false, error: 'Online booking is not open yet.' }, { status: 409 })
  }
  const from = params.get('from')

  try {
    const work = await prepareWork(db, {
      channel, services: params.getAll('service').slice(0, 12), postcode: params.get('postcode'), motorSystem: params.get('motor'),
    })
    if ('error' in work) return NextResponse.json({ ok: false, error: work.error }, { status: work.status })
    const slots = work.bookable
      ? await getFreeSlots(db, {
          channel, quote: work.quote, areaId: work.area?.id, days: work.settings.horizonDays,
          from: from && /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : undefined,
        })
      : []
    return NextResponse.json({ ok: true, live: slots.length > 0, slots, quote: work.quote })
  } catch (error: any) {
    console.error('[services/slots]', { message: error?.message })
    return NextResponse.json({ ok: false, error: 'We could not load free times. You can still ask for a date.' }, { status: 500 })
  }
}
