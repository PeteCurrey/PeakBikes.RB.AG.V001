import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'

const customerSchema = z.object({
  id: z.string().uuid().optional(),
  email: z.string().trim().email(),
  first_name: z.string().trim().max(100).nullable().optional(),
  last_name: z.string().trim().max(100).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  marketing_opt_in: z.boolean().default(false),
  consent_source: z.string().trim().max(80).nullable().optional(),
  tags: z.array(z.string()).default([]),
  notes: z.string().trim().nullable().optional(),
})

export async function GET(req: Request) {
  try {
    await requireAdminSession('customers:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { searchParams } = new URL(req.url)
    const q = searchParams.get('q')?.trim()

    let query = db
      .from('customers')
      .select(
        `
        *,
        orders ( id, order_number, total_gbp, status, created_at ),
        inquiries ( id, subject, status, created_at )
      `
      )
      .order('updated_at', { ascending: false })
      .limit(100)

    if (q) query = query.or(`email.ilike.%${q}%,first_name.ilike.%${q}%,last_name.ilike.%${q}%`)

    const { data, error } = await query
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, customers: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load customers.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('customers:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = customerSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid customer payload.' }, { status: 400 })
    }

    const { id: _id, ...input } = parsed.data
    const normalizedEmail = input.email.toLowerCase()

    const { data, error } = await db
      .from('customers')
      .upsert(
        {
          ...input,
          email: normalizedEmail,
          consent_recorded_at: input.marketing_opt_in ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'email' }
      )
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'customer.upserted',
      entityType: 'customer',
      entityId: data.id,
      afterData: { email: normalizedEmail, marketing_opt_in: input.marketing_opt_in },
    })

    return NextResponse.json({ ok: true, customer: data }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to save customer.' }, { status: 500 })
  }
}
