import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export async function GET(req: Request) {
  try {
    await requireAdminSession('audit:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json(
        { ok: false, error: 'Supabase service client not configured.' },
        { status: 503 }
      )
    }

    const { searchParams } = new URL(req.url)
    const entityType = searchParams.get('entity_type')?.trim()
    const action = searchParams.get('action')?.trim()
    const actor = searchParams.get('actor')?.trim()
    const limit = Math.min(100, Math.max(10, Number(searchParams.get('limit') ?? 50)))

    let query = db
      .from('audit_logs')
      .select('id, actor_id, actor_email, action, entity_type, entity_id, before_data, after_data, ip_address, created_at')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (entityType) query = query.eq('entity_type', entityType)
    if (action) query = query.ilike('action', `%${action}%`)
    if (actor) query = query.ilike('actor_email', `%${actor}%`)

    const { data, error } = await query
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true, logs: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load audit logs.' }, { status: 500 })
  }
}
