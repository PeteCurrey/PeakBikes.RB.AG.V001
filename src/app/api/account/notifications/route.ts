import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data, error } = await db
      .from('customer_notifications')
      .select('id, event_type, title, body, action_url, entity_type, entity_id, is_read, created_at')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })
      .limit(30)

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    const unreadCount = (data ?? []).filter((n: any) => !n.is_read).length

    return NextResponse.json(
      { ok: true, notifications: data ?? [], unreadCount },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load notifications.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const body = await req.json().catch(() => null)
    if (body?.markAll === true) {
      await db
        .from('customer_notifications')
        .update({ is_read: true })
        .eq('customer_id', customer.id)
        .eq('is_read', false)
      return NextResponse.json({ ok: true })
    }

    const id = z.string().uuid().safeParse(body?.id)
    if (!id.success) {
      return NextResponse.json({ ok: false, error: 'Valid notification id required.' }, { status: 400 })
    }

    await db
      .from('customer_notifications')
      .update({ is_read: true })
      .eq('id', id.data)
      .eq('customer_id', customer.id)

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to update notification.' }, { status: 500 })
  }
}
