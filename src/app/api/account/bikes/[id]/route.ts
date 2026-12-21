import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { recordAuditLog } from '@/lib/admin/audit'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const patchBikeSchema = z.object({
  frame_size: z.string().trim().max(40).optional().nullable(),
  colour: z.string().trim().max(80).optional().nullable(),
  registration_notes: z.string().trim().max(2000).optional().nullable(),
  is_primary: z.boolean().optional(),
})

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { customer } = await requireCustomerSession()
    const { id } = await params
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: bike, error } = await db
      .from('customer_bikes')
      .select('*')
      .eq('id', id)
      .eq('customer_id', customer.id)
      .maybeSingle()

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
    if (!bike) {
      return NextResponse.json({ ok: false, error: 'Bike not found.' }, { status: 404 })
    }

    const [historyRes, componentsRes, warrantiesRes, servicesRes, tasksRes, docsRes] =
      await Promise.all([
        db
          .from('bike_ownership_history')
          .select('*')
          .eq('bike_id', bike.id)
          .order('created_at', { ascending: true }),
        db
          .from('bike_components')
          .select('*')
          .eq('bike_id', bike.id)
          .eq('customer_id', customer.id)
          .order('status', { ascending: true })
          .order('created_at', { ascending: false }),
        db
          .from('bike_warranties')
          .select('*')
          .eq('bike_id', bike.id)
          .eq('customer_id', customer.id)
          .order('created_at', { ascending: false }),
        db
          .from('bike_service_records')
          .select('*')
          .eq('bike_id', bike.id)
          .eq('customer_id', customer.id)
          .order('service_date', { ascending: false }),
        db
          .from('bike_maintenance_tasks')
          .select('*')
          .eq('bike_id', bike.id)
          .eq('customer_id', customer.id)
          .order('next_due_at', { ascending: true }),
        db
          .from('order_documents')
          .select('id, doc_type, title, file_name, mime_type, file_size_bytes, created_at')
          .eq('bike_id', bike.id)
          .eq('customer_id', customer.id)
          .order('created_at', { ascending: false }),
      ])

    return NextResponse.json(
      {
        ok: true,
        bike,
        history: historyRes.data ?? [],
        components: componentsRes.data ?? [],
        warranties: warrantiesRes.data ?? [],
        services: servicesRes.data ?? [],
        maintenanceTasks: tasksRes.data ?? [],
        documents: docsRes.data ?? [],
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load bike details.' }, { status: 500 })
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { customer } = await requireCustomerSession()
    const { id } = await params
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const body = await req.json()
    const parsed = patchBikeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid bike update.' }, { status: 400 })
    }

    const { data: existing } = await db
      .from('customer_bikes')
      .select('id, customer_id')
      .eq('id', id)
      .eq('customer_id', customer.id)
      .maybeSingle()

    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Bike not found.' }, { status: 404 })
    }

    if (parsed.data.is_primary) {
      await db
        .from('customer_bikes')
        .update({ is_primary: false })
        .eq('customer_id', customer.id)
    }

    const { data: updated, error } = await db
      .from('customer_bikes')
      .update({
        ...parsed.data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('customer_id', customer.id)
      .select('*')
      .single()

    if (error || !updated) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Failed to update bike.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ ok: true, bike: updated })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update bike.' }, { status: 500 })
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { customer } = await requireCustomerSession()
    const { id } = await params
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: existing } = await db
      .from('customer_bikes')
      .select('id, ownership_reference, manufacturer, model, frame_serial_number, verification_status')
      .eq('id', id)
      .eq('customer_id', customer.id)
      .maybeSingle()

    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Bike not found.' }, { status: 404 })
    }

    const { error: delErr } = await db
      .from('customer_bikes')
      .delete()
      .eq('id', id)
      .eq('customer_id', customer.id)

    if (delErr) {
      return NextResponse.json({ ok: false, error: delErr.message }, { status: 500 })
    }

    await recordAuditLog({
      actorId: customer.authUserId,
      actorEmail: customer.email,
      action: 'customer.bike.removed',
      entityType: 'customer_bike',
      entityId: existing.id,
      beforeData: {
        ownershipReference: existing.ownership_reference,
        manufacturer: existing.manufacturer,
        model: existing.model,
        serialNumber: existing.frame_serial_number,
        verificationStatus: existing.verification_status,
      },
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to remove bike.' }, { status: 500 })
  }
}
