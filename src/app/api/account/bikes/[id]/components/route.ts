import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { recordRetentionEvent } from '@/lib/customer/peak-club'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const createComponentSchema = z.object({
  category: z.enum([
    'fork',
    'rear_shock',
    'brakes',
    'drivetrain',
    'wheels',
    'tyres',
    'dropper_post',
    'handlebars',
    'saddle',
    'other',
  ]),
  manufacturer: z.string().trim().min(1).max(120),
  model: z.string().trim().min(1).max(160),
  serial_number: z.string().trim().max(120).optional().nullable(),
  origin_type: z.enum(['original', 'upgrade', 'replacement']).default('original'),
  installed_at: z.string().trim().max(32).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  replaces_component_id: z.string().uuid().optional().nullable(),
})

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { customer } = await requireCustomerSession()
    const { id: bikeId } = await params
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: bike } = await db
      .from('customer_bikes')
      .select('id')
      .eq('id', bikeId)
      .eq('customer_id', customer.id)
      .maybeSingle()

    if (!bike) {
      return NextResponse.json({ ok: false, error: 'Bike not found.' }, { status: 404 })
    }

    const parsed = createComponentSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid component details.' },
        { status: 400 }
      )
    }

    const input = parsed.data
    const installedAt = input.installed_at || new Date().toISOString().slice(0, 10)

    const { data: component, error } = await db
      .from('bike_components')
      .insert({
        bike_id: bikeId,
        customer_id: customer.id,
        category: input.category,
        manufacturer: input.manufacturer,
        model: input.model,
        serial_number: input.serial_number ?? null,
        origin_type: input.replaces_component_id ? 'replacement' : input.origin_type,
        status: 'active',
        installed_at: installedAt,
        notes: input.notes ?? null,
      })
      .select('*')
      .single()

    if (error || !component) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Failed to add component.' },
        { status: 500 }
      )
    }

    if (input.replaces_component_id) {
      await db
        .from('bike_components')
        .update({
          status: 'replaced',
          replaced_at: installedAt,
          replaced_by_component_id: component.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', input.replaces_component_id)
        .eq('bike_id', bikeId)
        .eq('customer_id', customer.id)
    }

    await recordRetentionEvent({
      customerId: customer.id,
      authUserId: customer.authUserId,
      email: customer.email,
      eventType: 'component_added_or_replaced',
      entityType: 'bike_component',
      entityId: component.id,
      metadata: { bikeId, category: input.category, replaced: Boolean(input.replaces_component_id) },
    })

    return NextResponse.json({ ok: true, component }, { status: 201 })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to save component.' }, { status: 500 })
  }
}
