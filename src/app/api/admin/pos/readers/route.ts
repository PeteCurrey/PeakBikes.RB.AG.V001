import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { getStripeServerClient, isStripeTestModeConfigured } from '@/lib/payments/stripe-client'
import { recordAuditLog } from '@/lib/admin/audit'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const registerReaderSchema = z.object({
  registrationCode: z.string().trim().min(3).max(80),
  label: z.string().trim().min(2).max(120),
})

export async function GET() {
  try {
    await requireAdminSession('orders:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const [locRes, readerRes] = await Promise.all([
      db.from('stripe_terminal_locations').select('*').order('is_default', { ascending: false }),
      db.from('stripe_terminal_readers').select('*').order('created_at', { ascending: false }),
    ])

    let liveReaders: any[] = []
    if (isStripeTestModeConfigured()) {
      const stripe = getStripeServerClient()
      if (stripe) {
        const list = await stripe.terminal.readers.list({ limit: 20 }).catch(() => null)
        liveReaders = list?.data ?? []
      }
    }

    return NextResponse.json({
      ok: true,
      stripeConfigured: isStripeTestModeConfigured(),
      locations: locRes.data ?? [],
      readers: readerRes.data ?? [],
      liveReaders: liveReaders.map((r) => ({
        id: r.id,
        label: r.label,
        deviceType: r.device_type,
        status: r.status,
        location: r.location,
        ipAddress: r.ip_address,
      })),
    })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load Terminal readers.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('orders:fulfil')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    if (!isStripeTestModeConfigured()) {
      return NextResponse.json(
        { ok: false, error: 'Stripe test-mode credentials are not configured.' },
        { status: 503 }
      )
    }

    const stripe = getStripeServerClient()
    if (!stripe) {
      return NextResponse.json({ ok: false, error: 'Stripe client unavailable.' }, { status: 503 })
    }

    const parsed = registerReaderSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid reader payload.' },
        { status: 400 }
      )
    }

    const { data: locRow } = await db
      .from('stripe_terminal_locations')
      .select('*')
      .eq('is_default', true)
      .maybeSingle()

    let stripeLocationId =
      process.env.STRIPE_TERMINAL_LOCATION_ID?.trim() || locRow?.stripe_location_id || null

    if (!stripeLocationId) {
      const createdLoc = await stripe.terminal.locations.create({
        display_name: locRow?.display_name || 'Peak Bikes Chesterfield',
        address: {
          line1: locRow?.address_line1 || 'Unit 2 Old Brick Works Lane',
          city: locRow?.city || 'Chesterfield',
          postal_code: locRow?.postal_code || 'S41 7JD',
          country: 'GB',
        },
      })
      stripeLocationId = createdLoc.id
      if (locRow?.id) {
        await db
          .from('stripe_terminal_locations')
          .update({ stripe_location_id: stripeLocationId, updated_at: new Date().toISOString() })
          .eq('id', locRow.id)
      }
    }

    const reader = await stripe.terminal.readers.create({
      registration_code: parsed.data.registrationCode,
      label: parsed.data.label,
      location: stripeLocationId,
    })

    const { data: saved } = await db
      .from('stripe_terminal_readers')
      .upsert(
        {
          stripe_reader_id: reader.id,
          location_id: locRow?.id ?? null,
          stripe_location_id: stripeLocationId,
          label: reader.label ?? parsed.data.label,
          device_type: reader.device_type ?? 'stripe_s710',
          status: reader.status === 'online' ? 'online' : 'offline',
          ip_address: reader.ip_address ?? null,
          last_seen_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'stripe_reader_id' }
      )
      .select('*')
      .single()

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'admin.pos.reader_registered',
      entityType: 'stripe_terminal_reader',
      entityId: reader.id,
      afterData: { label: reader.label, stripeLocationId, deviceType: reader.device_type },
    })

    return NextResponse.json({ ok: true, reader: saved }, { status: 201 })
  } catch (err: any) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json(
      { ok: false, error: err?.message ?? 'Failed to register Terminal reader.' },
      { status: 500 }
    )
  }
}
