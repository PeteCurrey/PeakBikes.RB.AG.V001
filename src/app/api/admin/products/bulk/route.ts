import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'

const bulkSchema = z.object({
  productIds: z.array(z.string().uuid()).min(1),
  action: z.enum(['publish', 'unpublish', 'archive']),
})

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('products:publish')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const parsed = bulkSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid bulk request.' }, { status: 400 })
    }

    const { productIds, action } = parsed.data
    const statusMap = {
      publish: 'published',
      unpublish: 'draft',
      archive: 'archived',
    } as const

    const nextStatus = statusMap[action]
    const updates: Record<string, unknown> = {
      status: nextStatus,
      updated_at: new Date().toISOString(),
    }
    if (nextStatus === 'published') {
      updates.published_at = new Date().toISOString()
    }

    const { error } = await db.from('products').update(updates).in('id', productIds)
    if (error) {
      // The database names the first product that is not ready. Nothing is published.
      return NextResponse.json({ ok: false, error: error.message }, { status: error.code === '23514' ? 422 : 500 })
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: `product.bulk_${action}`,
      entityType: 'product',
      entityId: productIds.join(','),
      afterData: { count: productIds.length, status: nextStatus },
    })

    return NextResponse.json({ ok: true, updatedCount: productIds.length })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Bulk operation failed.' }, { status: 500 })
  }
}
