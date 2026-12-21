import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { supplierInputSchema } from '@/lib/admin/inventory'
import { recordAuditLog } from '@/lib/admin/audit'

export async function GET() {
  try {
    await requireAdminSession('suppliers:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { data, error } = await db
      .from('suppliers')
      .select(
        `
        *,
        supplier_products ( id, variant_id, supplier_sku, last_cost_gbp, min_order_qty, is_preferred )
      `
      )
      .order('name', { ascending: true })

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, suppliers: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load suppliers.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('suppliers:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = supplierInputSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid supplier payload.' }, { status: 400 })
    }

    const { id: _id, ...payload } = parsed.data
    const { data, error } = await db
      .from('suppliers')
      .insert({ ...payload, email: payload.email || null })
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'supplier.created',
      entityType: 'supplier',
      entityId: data.id,
      afterData: { name: data.name, lead_time_days: data.lead_time_days },
    })

    return NextResponse.json({ ok: true, supplier: data }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to create supplier.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('suppliers:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = supplierInputSchema.safeParse(await req.json())
    if (!parsed.success || !parsed.data.id) {
      return NextResponse.json({ ok: false, error: 'Valid supplier id and fields required.' }, { status: 400 })
    }

    const { id, ...payload } = parsed.data
    const { data, error } = await db
      .from('suppliers')
      .update({ ...payload, email: payload.email || null, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'supplier.updated',
      entityType: 'supplier',
      entityId: id,
      afterData: { name: data.name, is_active: data.is_active },
    })

    return NextResponse.json({ ok: true, supplier: data })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update supplier.' }, { status: 500 })
  }
}
