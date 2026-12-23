import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { recordAuditLog } from '@/lib/admin/audit'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { SUPPLIER_ADAPTERS } from '@/lib/suppliers/adapters'

const schema = z.object({
  supplierId: z.string().uuid(),
  file: z.string().min(1).max(15_000_000).optional(),
  /** When the supplier produced the file, not when we loaded it. */
  checkedAt: z.string().datetime(),
  full: z.boolean().default(true),
})

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('suppliers:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'The database is not available.' }, { status: 503 })
    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'Choose a file and say when the supplier made it.' }, { status: 400 })
    const input = parsed.data

    const { data: supplier } = await db.from('suppliers').select('id, name, adapter, column_map').eq('id', input.supplierId).maybeSingle()
    if (!supplier) return NextResponse.json({ ok: false, error: 'Supplier not found.' }, { status: 404 })
    const adapter = SUPPLIER_ADAPTERS[supplier.adapter]
    if (!adapter) return NextResponse.json({ ok: false, error: 'This supplier has no way to load stock yet.' }, { status: 400 })

    const { rows, errors } = await adapter.read({ file: input.file, columnMap: supplier.column_map ?? {} })
    if (errors.length > 0) {
      return NextResponse.json({ ok: false, error: 'Nothing was changed. Fix these rows and try again.', errors: errors.slice(0, 50) }, { status: 422 })
    }
    const { data, error } = await db.rpc('import_supplier_stock', {
      p_supplier_id: supplier.id, p_rows: rows, p_checked_at: input.checkedAt, p_full: input.full,
    })
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })
    await recordAuditLog({
      actorId: profile.id, actorEmail: profile.email, action: 'supplier.stock_imported', entityType: 'supplier',
      entityId: supplier.id, afterData: { name: supplier.name, rows: rows.length, ...data },
    })
    return NextResponse.json({ ok: true, result: data })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    console.error('[suppliers] stock import failed', { message: (err as Error)?.message })
    return NextResponse.json({ ok: false, error: 'The stock file could not be loaded.' }, { status: 500 })
  }
}
