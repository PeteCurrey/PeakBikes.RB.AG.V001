import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { recordAuditLog } from '@/lib/admin/audit'
import { createCustomerNotification } from '@/lib/customer/notifications'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const adminPatchSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('verify_bike'),
    bike_id: z.string().uuid(),
    verification_status: z.enum(['pending', 'verified', 'rejected', 'requires_info']),
    verification_notes: z.string().trim().max(2000).optional().nullable(),
  }),
  z.object({
    action: z.literal('verify_warranty'),
    warranty_id: z.string().uuid(),
    status: z.enum([
      'recorded',
      'registration_submitted',
      'registration_verified',
      'manufacturer_confirmed',
      'claim_submitted',
      'claim_resolved',
      'expired',
    ]),
    notes: z.string().trim().max(1000).optional().nullable(),
  }),
  z.object({
    action: z.literal('verify_service'),
    service_id: z.string().uuid(),
    verification_status: z.enum([
      'customer_submitted',
      'documentation_provided',
      'admin_verified',
      'approved_provider_verified',
    ]),
  }),
])

export async function GET(req: Request) {
  try {
    await requireAdminSession('customers:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { searchParams } = new URL(req.url)
    const q = searchParams.get('q')?.trim().toLowerCase() || ''
    const status = searchParams.get('status')?.trim() || ''

    let query = db
      .from('customer_bikes')
      .select(
        `
        *,
        customers ( id, email, first_name, last_name ),
        orders ( id, order_number, total_gbp, status ),
        bike_warranties ( id, warranty_provider, warranty_type, status, start_date, end_date ),
        bike_service_records ( id, service_reference, service_date, service_type, service_provider, verification_status )
      `
      )
      .order('created_at', { ascending: false })
      .limit(100)

    if (status) {
      query = query.eq('verification_status', status)
    }

    const { data, error } = await query
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    const bikes = (data ?? []).filter((b: any) => {
      if (!q) return true
      const cust = Array.isArray(b.customers) ? b.customers[0] : b.customers
      const hay = [
        b.ownership_reference,
        b.manufacturer,
        b.model,
        b.frame_serial_number,
        cust?.email,
        cust?.first_name,
        cust?.last_name,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })

    return NextResponse.json({ ok: true, bikes })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load bikes.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdminSession('customers:write')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const parsed = adminPatchSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid update.' },
        { status: 400 }
      )
    }

    const input = parsed.data
    const nowIso = new Date().toISOString()

    if (input.action === 'verify_bike') {
      const { data: bike } = await db
        .from('customer_bikes')
        .select('id, customer_id, ownership_reference, manufacturer, model, verification_status')
        .eq('id', input.bike_id)
        .maybeSingle()

      if (!bike) {
        return NextResponse.json({ ok: false, error: 'Bike not found.' }, { status: 404 })
      }

      const { data: updated, error } = await db
        .from('customer_bikes')
        .update({
          verification_status: input.verification_status,
          verification_notes: input.verification_notes ?? null,
          verified_at: input.verification_status === 'verified' ? nowIso : null,
          verified_by: input.verification_status === 'verified' ? admin.profile.id : null,
          updated_at: nowIso,
        })
        .eq('id', bike.id)
        .select('*')
        .single()

      if (error || !updated) {
        return NextResponse.json({ ok: false, error: error?.message || 'Update failed.' }, { status: 500 })
      }

      await db.from('bike_ownership_history').insert({
        bike_id: bike.id,
        customer_id: bike.customer_id,
        event_type: 'verification_updated',
        previous_status: bike.verification_status,
        new_status: input.verification_status,
        note: input.verification_notes || `Status updated to ${input.verification_status} by admin.`,
        actor_type: 'admin',
        actor_id: admin.profile.id,
      })

      await createCustomerNotification({
        customerId: bike.customer_id,
        eventType: 'bike_verification_updated',
        title: `Bike ${bike.ownership_reference}: ${input.verification_status.replace('_', ' ')}`,
        body: `${bike.manufacturer} ${bike.model} verification status is now ${input.verification_status.replace('_', ' ')}.`,
        actionUrl: `/account/bikes/${bike.id}`,
        entityType: 'customer_bike',
        entityId: bike.id,
      })

      await recordAuditLog({
        actorId: admin.profile.id,
        actorEmail: admin.profile.email,
        action: 'admin.bike.verification_updated',
        entityType: 'customer_bike',
        entityId: bike.id,
        beforeData: { verificationStatus: bike.verification_status },
        afterData: { verificationStatus: input.verification_status },
      })

      return NextResponse.json({ ok: true, bike: updated })
    }

    if (input.action === 'verify_warranty') {
      const { data: w } = await db
        .from('bike_warranties')
        .select('id, bike_id, customer_id, warranty_provider')
        .eq('id', input.warranty_id)
        .maybeSingle()

      if (!w) {
        return NextResponse.json({ ok: false, error: 'Warranty not found.' }, { status: 404 })
      }

      const { data: updated, error } = await db
        .from('bike_warranties')
        .update({
          status: input.status,
          notes: input.notes ?? null,
          verified_by: admin.profile.id,
          verified_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id', w.id)
        .select('*')
        .single()

      if (error || !updated) {
        return NextResponse.json({ ok: false, error: error?.message || 'Update failed.' }, { status: 500 })
      }

      await createCustomerNotification({
        customerId: w.customer_id,
        eventType: 'warranty_updated',
        title: `Warranty updated (${w.warranty_provider})`,
        body: `Your warranty record status is now ${input.status.replaceAll('_', ' ')}.`,
        actionUrl: `/account/bikes/${w.bike_id}`,
        entityType: 'bike_warranty',
        entityId: w.id,
      })

      await recordAuditLog({
        actorId: admin.profile.id,
        actorEmail: admin.profile.email,
        action: 'admin.bike_warranty.updated',
        entityType: 'bike_warranty',
        entityId: w.id,
        afterData: { status: input.status },
      })

      return NextResponse.json({ ok: true, warranty: updated })
    }

    // verify_service
    const { data: svcRec } = await db
      .from('bike_service_records')
      .select('id, bike_id, customer_id, service_reference')
      .eq('id', input.service_id)
      .maybeSingle()

    if (!svcRec) {
      return NextResponse.json({ ok: false, error: 'Service record not found.' }, { status: 404 })
    }

    const { data: updatedSvc, error: svcErr } = await db
      .from('bike_service_records')
      .update({
        verification_status: input.verification_status,
        verified_by: admin.profile.id,
        verified_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', svcRec.id)
      .select('*')
      .single()

    if (svcErr || !updatedSvc) {
      return NextResponse.json({ ok: false, error: svcErr?.message || 'Update failed.' }, { status: 500 })
    }

    await createCustomerNotification({
      customerId: svcRec.customer_id,
      eventType: 'service_verified',
      title: `Service record ${svcRec.service_reference} updated`,
      body: `Verification status: ${input.verification_status.replaceAll('_', ' ')}.`,
      actionUrl: `/account/bikes/${svcRec.bike_id}`,
      entityType: 'bike_service_record',
      entityId: svcRec.id,
    })

    await recordAuditLog({
      actorId: admin.profile.id,
      actorEmail: admin.profile.email,
      action: 'admin.bike_service.verified',
      entityType: 'bike_service_record',
      entityId: svcRec.id,
      afterData: { verificationStatus: input.verification_status },
    })

    return NextResponse.json({ ok: true, serviceRecord: updatedSvc })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update ownership record.' }, { status: 500 })
  }
}
