import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'

const moderateSchema = z.object({
  reviewId: z.string().uuid(),
  status: z.enum(['approved', 'rejected']),
})

export async function GET() {
  try {
    await requireAdminSession('reviews:moderate')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { data, error } = await db
      .from('product_reviews')
      .select('*, products ( name, slug ), customers ( email )')
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, reviews: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load reviews.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('reviews:moderate')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = moderateSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid moderation payload.' }, { status: 400 })
    }

    const { reviewId, status } = parsed.data
    const { data, error } = await db
      .from('product_reviews')
      .update({
        status,
        moderated_by: profile.id,
        moderated_at: new Date().toISOString(),
      })
      .eq('id', reviewId)
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: `review.${status}`,
      entityType: 'product_review',
      entityId: reviewId,
      afterData: { status },
    })

    return NextResponse.json({ ok: true, review: data })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to moderate review.' }, { status: 500 })
  }
}
