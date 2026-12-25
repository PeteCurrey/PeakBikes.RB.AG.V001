import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { productInputSchema } from '@/lib/admin/catalogue'
import { applyStatus } from '@/lib/admin/publish'
import { saveOpeningStock } from '@/lib/admin/stock'
import { recordAuditLog } from '@/lib/admin/audit'

export async function GET(req: Request) {
  try {
    const { profile } = await requireAdminSession('products:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { searchParams } = new URL(req.url)
    const q = searchParams.get('q')?.trim()
    const status = searchParams.get('status')?.trim()
    const productType = searchParams.get('type')?.trim()
    const brandId = searchParams.get('brand_id')?.trim()
    const categoryId = searchParams.get('category_id')?.trim()
    const stock = searchParams.get('stock')?.trim()
    const minPrice = searchParams.get('min_price')
    const maxPrice = searchParams.get('max_price')
    const sort = searchParams.get('sort') || 'updated_at_desc'

    let query = db.from('products').select(
      `
      id, slug, name, product_type, subtype, status, published_at, scheduled_publish_at,
      price_gbp, compare_at_gbp, in_stock, is_featured, image_url, tags, merchandising_flags,
      created_at, updated_at,
      brands!products_brand_id_fkey ( id, name, slug ),
      categories!products_category_id_fkey ( id, name, slug ),
      product_variants ( id, sku, title, price_gbp, cost_price_gbp, stock_count, is_active )
    `
    )

    if (q) query = query.or(`name.ilike.%${q}%,slug.ilike.%${q}%`)
    if (status) query = query.eq('status', status)
    if (productType) query = query.eq('product_type', productType)
    if (brandId) query = query.eq('brand_id', brandId)
    if (categoryId) query = query.eq('category_id', categoryId)
    if (stock === 'in_stock') query = query.eq('in_stock', true)
    if (stock === 'out_of_stock') query = query.eq('in_stock', false)
    if (minPrice && Number.isFinite(Number(minPrice))) query = query.gte('price_gbp', Number(minPrice))
    if (maxPrice && Number.isFinite(Number(maxPrice))) query = query.lte('price_gbp', Number(maxPrice))

    if (sort === 'price_asc') query = query.order('price_gbp', { ascending: true })
    else if (sort === 'price_desc') query = query.order('price_gbp', { ascending: false })
    else if (sort === 'name_asc') query = query.order('name', { ascending: true })
    else query = query.order('updated_at', { ascending: false })

    const { data, error } = await query.limit(200)
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    const canReadCost = hasPermission(profile.permissions, 'products:cost_read')
    const sanitized = (data ?? []).map((p: any) => ({
      ...p,
      product_variants: (p.product_variants ?? []).map((v: any) => {
        if (canReadCost) return v
        const { cost_price_gbp: _omitted, ...rest } = v
        return rest
      }),
    }))

    return NextResponse.json({ ok: true, products: sanitized, canReadCost })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load products.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('products:write')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const parsed = productInputSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Validation failed.', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const input = parsed.data

    if (
      (input.status === 'published' || input.status === 'scheduled' || input.status === 'archived') &&
      !hasPermission(profile.permissions, 'products:publish')
    ) {
      return NextResponse.json(
        { ok: false, error: 'Missing permission: products:publish' },
        { status: 403 }
      )
    }

    const hasCostEdit = input.variants.some((v) => v.cost_price_gbp !== null && v.cost_price_gbp !== undefined)
    if (hasCostEdit && !hasPermission(profile.permissions, 'products:cost_write')) {
      return NextResponse.json(
        { ok: false, error: 'Missing permission: products:cost_write' },
        { status: 403 }
      )
    }

    const primaryMedia = input.media.find((m) => m.is_primary) ?? input.media[0]
    const primaryCatId = input.category_id ?? input.category_ids[0] ?? null

    const { data: created, error: createError } = await db
      .from('products')
      .insert({
        name: input.name,
        slug: input.slug,
        product_type: input.product_type,
        subtype: input.subtype ?? null,
        brand_id: input.brand_id ?? null,
        category_id: primaryCatId,
        // Saved as a draft first: it can only go on sale once everything below is in place
        status: 'draft',
        scheduled_publish_at: input.scheduled_publish_at ?? null,
        price_gbp: input.price_gbp,
        compare_at_gbp: input.compare_at_gbp ?? null,
        tax_class: input.tax_class,
        in_stock: input.in_stock,
        is_featured: Boolean(input.merchandising_flags.featured ?? input.is_featured),
        image_url: primaryMedia?.url ?? null,
        gallery: input.media.map((m) => m.url),
        short_description: input.short_description ?? null,
        description: input.description ?? null,
        highlights: input.highlights,
        specs: input.specs,
        geometry: input.geometry,
        compatibility: input.compatibility,
        tags: input.tags,
        merchandising_flags: input.merchandising_flags,
        fitting_type: input.fitting_type || null,
        promo_schedule: input.promo_schedule,
      })
      .select('id, slug, name, status')
      .single()

    if (createError || !created) {
      return NextResponse.json(
        { ok: false, error: createError?.message ?? 'Failed to create product.' },
        { status: 500 }
      )
    }

    if (input.category_ids.length > 0) {
      await db.from('product_categories').insert(
        input.category_ids.map((cid, idx) => ({
          product_id: created.id,
          category_id: cid,
          is_primary: cid === primaryCatId || idx === 0,
        }))
      )
    }

    let stockNotice: string | null = null
    if (input.variants.length > 0) {
      const { data: savedVariants, error: varError } = await db.from('product_variants').insert(
        input.variants.map((v, idx) => ({
          product_id: created.id,
          sku: v.sku,
          barcode_gtin: v.barcode_gtin ?? null,
          title: v.title,
          option_values: v.option_values,
          price_gbp: v.price_gbp,
          compare_at_gbp: v.compare_at_gbp ?? null,
          cost_price_gbp: v.cost_price_gbp ?? null,
          weight_grams: v.weight_grams ?? null,
          shipping_class: v.shipping_class,
          stock_count: v.stock_count,
          is_active: v.is_active,
          sort_order: v.sort_order ?? idx,
        }))
      ).select('id, sku, stock_count')
      if (varError) {
        return NextResponse.json({ ok: false, error: varError.message }, { status: 400 })
      }
      stockNotice = await saveOpeningStock(db, savedVariants, profile.id)
    }

    if (input.media.length > 0) {
      await db.from('product_media').insert(
        input.media.map((m, idx) => ({
          product_id: created.id,
          variant_id: m.variant_id ?? null,
          media_type: m.media_type,
          storage_path: m.storage_path ?? null,
          url: m.url,
          alt_text: m.alt_text ?? null,
          caption: m.caption ?? null,
          is_primary: m.is_primary,
          rights_basis: m.rights_basis ?? null,
          sort_order: m.sort_order ?? idx,
        }))
      )
    }

    if (input.documents.length > 0) {
      await db.from('product_documents').insert(
        input.documents.map((d) => ({
          product_id: created.id,
          title: d.title,
          doc_type: d.doc_type,
          url: d.url,
          file_size_bytes: d.file_size_bytes ?? null,
        }))
      )
    }

    const relations = [
      ...input.related_product_ids.map((rid, idx) => ({
        product_id: created.id,
        related_product_id: rid,
        relation_type: 'related',
        sort_order: idx,
      })),
      ...input.recommended_accessory_ids.map((rid, idx) => ({
        product_id: created.id,
        related_product_id: rid,
        relation_type: 'recommended_accessory',
        sort_order: idx,
      })),
    ]
    if (relations.length > 0) {
      await db.from('product_relations').insert(relations)
    }

    const { status: savedStatus, notice } = await applyStatus(db, created.id, input.status, 'draft', input.scheduled_publish_at)

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'product.created',
      entityType: 'product',
      entityId: created.id,
      afterData: { slug: created.slug, name: created.name, status: savedStatus },
    })

    return NextResponse.json({ ok: true, product: { ...created, status: savedStatus }, notice: [notice, stockNotice].filter(Boolean).join(' ') || null }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to create product.' }, { status: 500 })
  }
}
