import { NextResponse } from 'next/server'
import { z } from 'zod'
import { BasketError, readBasket, visitSlots } from '@/lib/checkout/basket'
import { fittingLimit } from '@/lib/services/fitting'
import { isPackage, needsMotorSystem } from '@/lib/services/shared'
import { getClientIp, isRateLimited } from '@/lib/rate-limit'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const schema = z.object({
  items: z.array(z.object({ variantId: z.string().uuid(), qty: z.number().int().min(1).max(20), fit: z.boolean().optional() })).min(1).max(50),
  method: z.enum(['delivery', 'collection']),
  postcode: z.string().trim().max(12).nullish(),
  packageSlug: z.string().trim().max(120).nullish(),
})

/** What the basket costs right now: prices, stock, delivery, and free times for any fitting. Saves nothing. */
export async function POST(req: Request) {
  const db = createSupabaseServiceClient()
  if (!db) return NextResponse.json({ ok: false, error: 'The shop is not available at the moment.' }, { status: 503 })
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'We could not read your basket.' }, { status: 400 })
  if (await isRateLimited(db, 'quote', getClientIp(req), 120, 600)) {
    return NextResponse.json({ ok: false, error: 'Too many requests. Please wait a few minutes.' }, { status: 429 })
  }
  try {
    const basket = await readBasket(db, parsed.data)
    const { visit } = basket
    return NextResponse.json({
      ok: true,
      goodsGbp: basket.goodsGbp,
      method: basket.method,
      collection: basket.rules.collectionEnabled,
      delivery: basket.delivery,
      lines: basket.lines.map((line) => ({
        variantId: line.variantId, name: line.name, title: line.title, qty: line.qty, unitPriceGbp: line.unitPriceGbp,
        supply: line.supply, leadTimeDays: line.supply === 'supplier' ? line.leadTimeDays : null, most: line.most, isBike: line.isBike,
        fit: line.fit, spare: line.fit ? Math.max(0, line.qty - fittingLimit(line.offer!)) : 0,
      })),
      visit: visit && {
        title: visit.title, minutes: visit.minutes, from: visit.from, quote: visit.work, handover: visit.handovers.length > 0,
        slots: await visitSlots(db, visit),
        packages: visit.work
          ? visit.services
              .filter((service) => isPackage(service) && service.bookingMode === 'instant' && service.priceType === 'fixed' && !needsMotorSystem(visit.services, [service.slug]))
              .map((service) => ({
                slug: service.slug, name: service.name, priceGbp: service.priceGbp, bikeTypes: service.bikeTypes,
                fitsFree: visit.work!.lines.some((line) => visit.services.find((job) => job.slug === line.slug)?.freeFittingWith.includes(service.slug)),
              }))
          : [],
      },
    })
  } catch (error: any) {
    if (error instanceof BasketError) return NextResponse.json({ ok: false, code: error.code, error: error.message }, { status: error.status })
    console.error('[checkout/quote]', { message: error?.message })
    return NextResponse.json({ ok: false, error: 'We could not price your basket. Please try again.' }, { status: 500 })
  }
}
