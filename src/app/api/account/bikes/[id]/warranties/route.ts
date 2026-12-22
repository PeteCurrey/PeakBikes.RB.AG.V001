import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { createCustomerNotification } from '@/lib/customer/notifications'
import { recordRetentionEvent } from '@/lib/customer/peak-club'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const createWarrantySchema = z.object({
  component_id: z.string().uuid().optional().nullable(),
  warranty_scope: z.enum(['bike', 'manufacturer', 'product', 'component']).default('bike'),
  warranty_provider: z.string().trim().min(1).max(160),
  warranty_type: z.string().trim().min(1).max(120),
  warranty_reference: z.string().trim().max(120).optional().nullable(),
  start_date: z.string().trim().max(32).optional().nullable(),
  end_date: z.string().trim().max(32).optional().nullable(),
  coverage_description: z.string().trim().max(2000).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  submit_registration: z.boolean().optional(),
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
      .select('id, manufacturer, model, ownership_reference')
      .eq('id', bikeId)
      .eq('customer_id', customer.id)
      .maybeSingle()

    if (!bike) {
      return NextResponse.json({ ok: false, error: 'Bike not found.' }, { status: 404 })
    }

    const parsed = createWarrantySchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid warranty details.' },
        { status: 400 }
      )
    }

    const input = parsed.data
    const status = input.submit_registration ? 'registration_submitted' : 'recorded'

    const { data: warranty, error } = await db
      .from('bike_warranties')
      .insert({
        bike_id: bikeId,
        customer_id: customer.id,
        component_id: input.component_id ?? null,
        warranty_scope: input.warranty_scope,
        warranty_provider: input.warranty_provider,
        warranty_type: input.warranty_type,
        warranty_reference: input.warranty_reference ?? null,
        start_date: input.start_date || null,
        end_date: input.end_date || null,
        coverage_description: input.coverage_description ?? null,
        status,
        notes: input.notes ?? null,
      })
      .select('*')
      .single()

    if (error || !warranty) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Failed to save warranty record.' },
        { status: 500 }
      )
    }

    await db
      .from('customer_bikes')
      .update({
        warranty_status: input.submit_registration ? 'registered' : 'recorded',
        updated_at: new Date().toISOString(),
      })
      .eq('id', bikeId)
      .eq('customer_id', customer.id)

    await createCustomerNotification({
      customerId: customer.id,
      eventType: 'warranty_recorded',
      title: `Warranty record added (${bike.ownership_reference})`,
      body: `${input.warranty_provider} (${input.warranty_type}) recorded for ${bike.manufacturer} ${bike.model}.`,
      actionUrl: `/account/bikes/${bikeId}`,
      entityType: 'bike_warranty',
      entityId: warranty.id,
    })

    await recordRetentionEvent({
      customerId: customer.id,
      authUserId: customer.authUserId,
      email: customer.email,
      eventType: 'warranty_recorded',
      entityType: 'bike_warranty',
      entityId: warranty.id,
      metadata: { bikeId, scope: input.warranty_scope },
    })

    return NextResponse.json({ ok: true, warranty }, { status: 201 })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to save warranty.' }, { status: 500 })
  }
}
