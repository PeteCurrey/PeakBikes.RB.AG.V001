import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { createSupabaseServiceClient, isSupabaseConfigured } from '@/lib/supabase/server'

const SaveBuildSchema = z.object({
  title: z.string().trim().min(1).max(80).default('Custom Trail Build'),
  discipline: z.string().trim().max(40).nullable().optional(),
  frameSize: z.string().trim().max(10).nullable().optional(),
  budgetGbp: z.number().nonnegative().nullable().optional(),
  baseBikeSlug: z.string().trim().min(1).max(120),
  componentSlugs: z.array(z.string().trim().max(120)).max(15).default([]),
  estimatedTotalGbp: z.number().nonnegative(),
  compatibilityStatus: z.enum(['COMPATIBLE', 'INCOMPATIBLE', 'UNVERIFIED']),
})

export async function GET() {
  try {
    const { customer } = await requireCustomerSession()
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, builds: [] })
    }
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: true, builds: [] })
    }

    const { data, error } = await db
      .from('ai_bike_builds')
      .select('id, title, discipline, frame_size, budget_gbp, base_bike_slug, component_slugs, estimated_total_gbp, compatibility_status, created_at')
      .eq('customer_auth_user_id', customer.authUserId)
      .order('created_at', { ascending: false })
      .limit(20)

    if (error) {
      return NextResponse.json({ ok: false, error: error.message, builds: [] }, { status: 500 })
    }
    return NextResponse.json(
      { ok: true, builds: data ?? [] },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load saved builds.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const parsed = SaveBuildSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid build payload.' }, { status: 400 })
    }
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data, error } = await db
      .from('ai_bike_builds')
      .insert({
        customer_auth_user_id: customer.authUserId,
        title: parsed.data.title,
        discipline: parsed.data.discipline ?? null,
        frame_size: parsed.data.frameSize ?? null,
        budget_gbp: parsed.data.budgetGbp ?? null,
        base_bike_slug: parsed.data.baseBikeSlug,
        component_slugs: parsed.data.componentSlugs,
        estimated_total_gbp: parsed.data.estimatedTotalGbp,
        compatibility_status: parsed.data.compatibilityStatus,
      })
      .select('id, title, discipline, frame_size, budget_gbp, base_bike_slug, component_slugs, estimated_total_gbp, compatibility_status, created_at')
      .single()

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
    return NextResponse.json({ ok: true, build: data }, { status: 201 })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to save build.' }, { status: 500 })
  }
}
