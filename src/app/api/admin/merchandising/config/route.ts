import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'
import { merchandisingConfigSchema } from '@/lib/admin/merchandising'

const CONFIG_KEY = 'storefront_merchandising_global'

export async function GET() {
  try {
    await requireAdminSession('cms:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data, error } = await db
      .from('storefront_merchandising_config')
      .select('value_json, updated_at')
      .eq('key', CONFIG_KEY)
      .maybeSingle()

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      ok: true,
      config: data?.value_json ?? {
        featuredProductSlugs: ['enduro-carbon-pro-29', 'summit-drive-e-mtb', 'trail-scout-hardtail-29'],
        newArrivalSlugs: ['summit-drive-e-mtb', 'gravity-dh-9-factory'],
        featuredBrandSlugs: ['peak-bikes', 'fox', 'rockshox', 'shimano', 'sram', 'maxxis'],
        campaignPriorityCollectionSlug: null,
      },
    })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load merchandising config.' }, { status: 500 })
  }
}

export async function PUT(req: Request) {
  try {
    const { profile } = await requireAdminSession('merchandising:manage')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const parsed = merchandisingConfigSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid merchandising config.' }, { status: 400 })
    }

    const { error } = await db.from('storefront_merchandising_config').upsert(
      {
        key: CONFIG_KEY,
        value_json: parsed.data,
        updated_by: profile.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    )

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 400 })
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'merchandising.config_updated',
      entityType: 'storefront_merchandising_config',
      entityId: CONFIG_KEY,
      afterData: parsed.data,
    })

    revalidatePath('/')
    revalidatePath('/bikes')

    return NextResponse.json({ ok: true, config: parsed.data })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to save merchandising config.' }, { status: 500 })
  }
}
