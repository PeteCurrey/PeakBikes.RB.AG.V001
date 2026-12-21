import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireAdminSession('products:write')
    const { id } = await context.params
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: source, error } = await db
      .from('products')
      .select('*, product_variants(*), product_media(*)')
      .eq('id', id)
      .single()

    if (error || !source) {
      return NextResponse.json({ ok: false, error: 'Source product not found.' }, { status: 404 })
    }

    const suffix = Date.now().toString().slice(-5)
    const newSlug = `${source.slug}-copy-${suffix}`

    const { data: copy, error: copyErr } = await db
      .from('products')
      .insert({
        name: `${source.name} (Copy)`,
        slug: newSlug,
        product_type: source.product_type,
        subtype: source.subtype,
        brand_id: source.brand_id,
        category_id: source.category_id,
        status: 'draft',
        price_gbp: source.price_gbp,
        compare_at_gbp: source.compare_at_gbp,
        tax_class: source.tax_class,
        in_stock: false,
        is_featured: false,
        image_url: source.image_url,
        gallery: source.gallery,
        short_description: source.short_description,
        description: source.description,
        highlights: source.highlights,
        specs: source.specs,
        geometry: source.geometry,
        compatibility: source.compatibility,
        tags: source.tags,
        merchandising_flags: {},
      })
      .select('id, slug, name')
      .single()

    if (copyErr || !copy) {
      return NextResponse.json({ ok: false, error: copyErr?.message ?? 'Duplicate failed.' }, { status: 500 })
    }

    if (Array.isArray(source.product_variants) && source.product_variants.length > 0) {
      await db.from('product_variants').insert(
        source.product_variants.map((v: any, idx: number) => ({
          product_id: copy.id,
          sku: `${v.sku}-COPY-${suffix}`,
          barcode_gtin: null,
          title: v.title,
          option_values: v.option_values,
          price_gbp: v.price_gbp,
          compare_at_gbp: v.compare_at_gbp,
          cost_price_gbp: v.cost_price_gbp,
          weight_grams: v.weight_grams,
          shipping_class: v.shipping_class,
          stock_count: 0,
          is_active: true,
          sort_order: idx,
        }))
      )
    }

    if (Array.isArray(source.product_media) && source.product_media.length > 0) {
      await db.from('product_media').insert(
        source.product_media.map((m: any) => ({
          product_id: copy.id,
          media_type: m.media_type,
          storage_path: m.storage_path,
          url: m.url,
          alt_text: m.alt_text,
          caption: m.caption,
          is_primary: m.is_primary,
          sort_order: m.sort_order,
        }))
      )
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'product.duplicated',
      entityType: 'product',
      entityId: copy.id,
      afterData: { sourceProductId: id, newSlug: copy.slug },
    })

    return NextResponse.json({ ok: true, product: copy }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to duplicate product.' }, { status: 500 })
  }
}
