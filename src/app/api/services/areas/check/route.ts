import { NextResponse } from 'next/server'
import { z } from 'zod'
import { checkMobilePostcodeCoverage, getMobileServiceAreas, normalizeUkPostcode } from '@/lib/services/areas'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { getCustomerSessionContext } from '@/lib/customer/auth'

const outOfAreaSchema = z.object({
  postcode: z.string().trim().min(2, 'Please enter your postcode.').max(20),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  name: z.string().trim().max(120).optional().nullable(),
  bikeType: z.string().trim().max(60).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  website_hp: z.string().max(100).optional(),
})

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const postcode = searchParams.get('postcode')

  if (postcode) {
    const result = await checkMobilePostcodeCoverage(postcode)
    return NextResponse.json({ ok: true, ...result })
  }

  const areas = await getMobileServiceAreas()
  return NextResponse.json({ ok: true, areas })
}

export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 })
  }

  const parsed = outOfAreaSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid enquiry details.' },
      { status: 400 }
    )
  }

  if (parsed.data.website_hp && parsed.data.website_hp.trim().length > 0) {
    return NextResponse.json({ ok: true })
  }

  const db = createSupabaseServiceClient()
  if (!db) {
    return NextResponse.json(
      { ok: false, error: 'Service database is not configured.' },
      { status: 503 }
    )
  }

  const session = await getCustomerSessionContext()
  const normalizedPostcode = normalizeUkPostcode(parsed.data.postcode)

  const { error } = await db.from('mobile_area_enquiries').insert({
    postcode: normalizedPostcode,
    email: parsed.data.email.toLowerCase(),
    name: parsed.data.name?.trim() || null,
    bike_type: parsed.data.bikeType?.trim() || null,
    notes: parsed.data.notes?.trim() || null,
    customer_id: session.customer?.id ?? null,
    status: 'new',
  })

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    ok: true,
    message: `Thanks — we've logged your expansion request for ${normalizedPostcode} and will notify you if mobile coverage opens in your area.`,
  })
}
