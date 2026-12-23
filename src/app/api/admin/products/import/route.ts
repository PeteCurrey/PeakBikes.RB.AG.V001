import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { toImportRow, validateProductCsv } from '@/lib/admin/csv'
import { recordAuditLog } from '@/lib/admin/audit'

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('products:write')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const body = (await req.json().catch(() => null)) as { csv?: string } | null
    if (!body?.csv || typeof body.csv !== 'string') {
      return NextResponse.json({ ok: false, error: 'Missing csv payload.' }, { status: 400 })
    }

    const { rows, errors } = validateProductCsv(body.csv)
    if (errors.length > 0) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Nothing was imported. Fix these rows and try again.',
          errors,
        },
        { status: 422 }
      )
    }

    const hasCosts = rows.some((r) => r.cost_price_gbp !== undefined)
    if (hasCosts && !hasPermission(profile.permissions, 'products:cost_write')) {
      return NextResponse.json(
        { ok: false, error: 'Missing permission: products:cost_write for cost_price_gbp column.' },
        { status: 403 }
      )
    }

    const hasPublish = rows.some((r) => r.status === 'published' || r.status === 'archived')
    if (hasPublish && !hasPermission(profile.permissions, 'products:publish')) {
      return NextResponse.json(
        { ok: false, error: 'Missing permission: products:publish for status updates.' },
        { status: 403 }
      )
    }

    // One database call: either every row is saved or none is
    const { data, error } = await db.rpc('import_products', { p_rows: rows.map(toImportRow), p_actor: profile.id })
    if (error) {
      let problems: { row: number | null; field: string; message: string }[] = []
      try {
        problems = JSON.parse(error.details ?? '[]')
      } catch {
        console.error('[products] import failed', { code: error.code, message: error.message })
      }
      return NextResponse.json(
        { ok: false, error: 'Nothing was imported. Fix these rows and try again.', errors: problems },
        { status: problems.length ? 422 : 500 }
      )
    }
    const { created: createdCount, updated: updatedCount } = data as { created: number; updated: number; products: number }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'product.csv_imported',
      entityType: 'product',
      afterData: { rowsProcessed: rows.length, createdCount, updatedCount },
    })

    return NextResponse.json({ ok: true, createdCount, updatedCount })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'CSV import failed.' }, { status: 500 })
  }
}
