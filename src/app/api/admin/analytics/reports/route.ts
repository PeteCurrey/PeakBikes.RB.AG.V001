import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'

const saveReportSchema = z.object({
  name: z.string().trim().min(2).max(120),
  reportType: z.enum(['executive', 'sales', 'products', 'inventory', 'customers', 'marketing', 'seo']),
  filtersJson: z.record(z.string(), z.unknown()).default({}),
})

export async function GET() {
  try {
    await requireAdminSession('analytics:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { data, error } = await db
      .from('saved_reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, reports: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load reports.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('analytics:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = saveReportSchema.safeParse(await req.json())
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid report payload.' }, { status: 400 })

    const { data, error } = await db
      .from('saved_reports')
      .insert({
        name: parsed.data.name,
        report_type: parsed.data.reportType,
        filters_json: parsed.data.filtersJson,
        created_by: profile.id,
      })
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'analytics.report_saved',
      entityType: 'saved_report',
      entityId: data.id,
      afterData: { name: data.name, reportType: data.report_type },
    })

    return NextResponse.json({ ok: true, report: data }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to save report.' }, { status: 500 })
  }
}
