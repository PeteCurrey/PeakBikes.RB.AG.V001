import { NextResponse } from 'next/server'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { customerConsentUpdateSchema } from '@/lib/customer/validation'
import { CONSENT_PURPOSES } from '@/lib/admin/crm'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data, error } = await db
      .from('customer_consents')
      .select('id, purpose, status, source, granted_at, withdrawn_at, created_at')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    const latestByPurpose: Record<string, string> = {}
    for (const p of CONSENT_PURPOSES) {
      const hit = (data ?? []).find((row: any) => row.purpose === p)
      latestByPurpose[p] = hit ? hit.status : 'withdrawn'
    }

    return NextResponse.json(
      { ok: true, consents: latestByPurpose, history: data ?? [] },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load consents.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const parsed = customerConsentUpdateSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid consent payload.' }, { status: 400 })
    }

    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const now = new Date().toISOString()
    const { error } = await db.from('customer_consents').insert({
      customer_id: customer.id,
      purpose: parsed.data.purpose,
      channel: 'web',
      source: 'customer_dashboard',
      status: parsed.data.status,
      granted_at: parsed.data.status === 'granted' ? now : null,
      withdrawn_at: parsed.data.status === 'withdrawn' ? now : null,
    })

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    if (parsed.data.purpose === 'marketing_email') {
      await db
        .from('customers')
        .update({
          marketing_opt_in: parsed.data.status === 'granted',
          consent_recorded_at: now,
          consent_source: 'customer_dashboard',
          updated_at: now,
        })
        .eq('id', customer.id)
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to update consent.' }, { status: 500 })
  }
}
