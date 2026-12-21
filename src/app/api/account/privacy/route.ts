import { NextResponse } from 'next/server'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { customerPrivacyRequestCreateSchema } from '@/lib/customer/validation'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data, error } = await db
      .from('customer_privacy_requests')
      .select('id, request_type, status, notes, requested_at, completed_at')
      .eq('customer_id', customer.id)
      .order('requested_at', { ascending: false })
      .limit(20)

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json(
      { ok: true, requests: data ?? [] },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load privacy requests.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const parsed = customerPrivacyRequestCreateSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid privacy request.' }, { status: 400 })
    }

    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data, error } = await db
      .from('customer_privacy_requests')
      .insert({
        customer_id: customer.id,
        request_type: parsed.data.requestType,
        status: 'pending',
        notes: parsed.data.notes || null,
      })
      .select('id, request_type, status, notes, requested_at, completed_at')
      .single()

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: error?.message ?? 'Failed to submit privacy request.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ ok: true, request: data }, { status: 201 })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to submit privacy request.' }, { status: 500 })
  }
}
