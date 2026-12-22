import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'
import { collectionInputSchema } from '@/lib/admin/merchandising'

export async function GET() {
  try {
    await requireAdminSession('cms:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data, error } = await db
      .from('storefront_collections')
      .select('*, storefront_collection_products(id, product_slug, display_order, merchandising_note)')
      .order('display_order', { ascending: true })

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true, collections: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load collections.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('merchandising:manage')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const parsed = collectionInputSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Invalid collection payload.', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const input = parsed.data
    if (
      (input.status === 'published' || input.status === 'scheduled') &&
      !hasPermission(profile.permissions, 'cms:publish')
    ) {
      return NextResponse.json(
        { ok: false, error: 'Missing permission: cms:publish required to publish or schedule collections.' },
        { status: 403 }
      )
    }

    const now = new Date().toISOString()
    const { data: collection, error } = await db
      .from('storefront_collections')
      .upsert(
        {
          ...(input.id ? { id: input.id } : {}),
          slug: input.slug,
          internal_name: input.internalName,
          public_title: input.publicTitle,
          description: input.description,
          hero_image_url: input.heroImageUrl ?? null,
          mobile_hero_image_url: input.mobileHeroImageUrl ?? null,
          status: input.status,
          display_order: input.displayOrder,
          starts_at: input.startsAt ?? null,
          ends_at: input.endsAt ?? null,
          scheduled_publish_at: input.status === 'scheduled' ? input.scheduledPublishAt ?? null : null,
          published_at: input.status === 'published' ? now : null,
          seo_title: input.seoTitle ?? null,
          seo_description: input.seoDescription ?? null,
          og_image_url: input.ogImageUrl ?? null,
          created_by: profile.id,
          updated_at: now,
        },
        { onConflict: 'slug' }
      )
      .select('*')
      .single()

    if (error || !collection) {
      return NextResponse.json({ ok: false, error: error?.message ?? 'Failed to save collection.' }, { status: 400 })
    }

    // Replace ordered product slugs using real catalogue references
    await db.from('storefront_collection_products').delete().eq('collection_id', collection.id)
    if (input.productSlugs.length > 0) {
      const { data: matchedProducts } = await db
        .from('products')
        .select('id, slug')
        .in('slug', input.productSlugs)

      const idBySlug = new Map((matchedProducts ?? []).map((p: any) => [p.slug, p.id]))
      await db.from('storefront_collection_products').insert(
        input.productSlugs.map((slug, idx) => ({
          collection_id: collection.id,
          product_id: idBySlug.get(slug) ?? null,
          product_slug: slug,
          display_order: idx,
        }))
      )
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'merchandising.collection_saved',
      entityType: 'storefront_collection',
      entityId: collection.id,
      afterData: { slug: collection.slug, status: collection.status, productCount: input.productSlugs.length },
    })

    revalidatePath('/bikes')
    revalidatePath('/')

    return NextResponse.json({ ok: true, collection }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to save collection.' }, { status: 500 })
  }
}
