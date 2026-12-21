import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'

const navSchema = z.object({
  location: z.enum(['header', 'footer']),
  itemsJson: z.array(
    z.object({
      label: z.string().trim().min(1).max(80),
      href: z.string().trim().min(1).max(300),
      sortOrder: z.number().int().default(0),
    })
  ),
})

export async function GET() {
  try {
    await requireAdminSession('cms:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { data, error } = await db.from('navigation_menus').select('*')
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, menus: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load navigation.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('cms:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = navSchema.safeParse(await req.json())
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid navigation payload.' }, { status: 400 })

    const { data, error } = await db
      .from('navigation_menus')
      .upsert(
        {
          location: parsed.data.location,
          items_json: parsed.data.itemsJson,
          updated_by: profile.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'location' }
      )
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'cms.navigation_updated',
      entityType: 'navigation_menu',
      entityId: parsed.data.location,
      afterData: { itemCount: parsed.data.itemsJson.length },
    })

    return NextResponse.json({ ok: true, menu: data })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to save navigation.' }, { status: 500 })
  }
}
