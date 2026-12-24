import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { productInputSchema } from '@/lib/admin/catalogue'
import { planVariantSync } from '@/lib/admin/variant-sync'
import { applyStatus } from '@/lib/admin/publish'
import { recordAuditLog } from '@/lib/admin/audit'

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireAdminSession('products:read')
    const { id } = await context.params
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: product, error } = await db
      .from('products')
      .select(
        `
        *,
        product_categories ( category_id, is_primary ),
        product_variants ( * ),
        product_media ( * ),
        product_documents ( * ),
        product_relations!product_relations_product_id_fkey ( related_product_id, relation_type, sort_order )
      `
      )
      .eq('id', id)
      .single()

    if (error || !product) {
      return NextResponse.json({ ok: false, error: 'Product not found.' }, { status: 404 })
    }

    const canReadCost = hasPermission(profile.permissions, 'products:cost_read')
    if (!canReadCost && Array.isArray(product.product_variants)) {
      product.product_variants = product.product_variants.map((v: any) => {
        const { cost_price_gbp: _omitted, ...rest } = v
        return rest
      })
    }

    return NextResponse.json({ ok: true, product, canReadCost })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load product.' }, { status: 500 })
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireAdminSession('products:write')
    const { id } = await context.params
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: before } = await db
      .from('products')
      .select('id, slug, name, status, price_gbp, compare_at_gbp')
      .eq('id', id)
      .single()

    if (!before) {
      return NextResponse.json({ ok: false, error: 'Product not found.' }, { status: 404 })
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
      input.status !== before.status &&
      !hasPermission(profile.permissions, 'products:publish')
    ) {
      return NextResponse.json(
        { ok: false, error: 'Missing permission: products:publish' },
        { status: 403 }
      )
    }

    const hasCostField = input.variants.some(
      (v) => v.cost_price_gbp !== null && v.cost_price_gbp !== undefined
    )
    if (hasCostField && !hasPermission(profile.permissions, 'products:cost_write')) {
      return NextResponse.json(
        { ok: false, error: 'Missing permission: products:cost_write' },
        { status: 403 }
      )
    }

    const primaryMedia = input.media.find((m) => m.is_primary) ?? input.media[0]
    const primaryCatId = input.category_id ?? input.category_ids[0] ?? null

    const { error: updateErr } = await db
      .from('products')
      .update({
        name: input.name,
        slug: input.slug,
        product_type: input.product_type,
        subtype: input.subtype ?? null,
        brand_id: input.brand_id ?? null,
        category_id: primaryCatId,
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
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    if (updateErr) {
      return NextResponse.json({ ok: false, error: updateErr.message }, { status: 400 })
    }

    // Sync categories
    await db.from('product_categories').delete().eq('product_id', id)
    if (input.category_ids.length > 0) {
      await db.from('product_categories').insert(
        input.category_ids.map((cid, idx) => ({
          product_id: id,
          category_id: cid,
          is_primary: cid === primaryCatId || idx === 0,
        }))
      )
    }

    // Sync variants identity-preservingly: update existing in place, insert new, soft-deactivate removed
    const { data: existingVariants } = await db
      .from('product_variants')
      .select('id, sku, cost_price_gbp, is_active')
      .eq('product_id', id)

    const syncPlan = planVariantSync({
      productId: id,
      existingVariants: (existingVariants ?? []) as any[],
      incomingVariants: input.variants,
      canWriteCost: hasPermission(profile.permissions, 'products:cost_write'),
    })

    for (const upd of syncPlan.toUpdate) {
      const { error: updErr } = await db
        .from('product_variants')
        .update(upd.row)
        .eq('id', upd.id)
        .eq('product_id', id)
      if (updErr) {
        return NextResponse.json({ ok: false, error: updErr.message }, { status: 400 })
      }
    }

    if (syncPlan.toInsert.length > 0) {
      const { data: insertedVars, error: insErr } = await db
        .from('product_variants')
        .insert(syncPlan.toInsert)
        .select('id, stock_count')
      if (insErr) {
        return NextResponse.json({ ok: false, error: insErr.message }, { status: 400 })
      }
      if (insertedVars && insertedVars.length > 0) {
        const { data: defaultLoc } = await db
          .from('stock_locations')
          .select('id')
          .eq('is_default', true)
          .maybeSingle()
        if (defaultLoc) {
          await db.from('inventory_levels').upsert(
            insertedVars.map((nv: any) => ({
              variant_id: nv.id,
              location_id: defaultLoc.id,
              on_hand: Number(nv.stock_count ?? 0),
              reserved: 0,
              available_to_sell: Number(nv.stock_count ?? 0),
            })),
            { onConflict: 'variant_id,location_id' }
          )
        }
      }
    }

    if (syncPlan.toDeactivateIds.length > 0) {
      const { error: deactErr } = await db
        .from('product_variants')
        .update({ is_active: false })
        .in('id', syncPlan.toDeactivateIds)
        .eq('product_id', id)
      if (deactErr) {
        return NextResponse.json({ ok: false, error: deactErr.message }, { status: 400 })
      }
    }

    // Sync media & documents & relations
    await db.from('product_media').delete().eq('product_id', id)
    if (input.media.length > 0) {
      await db.from('product_media').insert(
        input.media.map((m, idx) => ({
          product_id: id,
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

    await db.from('product_documents').delete().eq('product_id', id)
    if (input.documents.length > 0) {
      await db.from('product_documents').insert(
        input.documents.map((d) => ({
          product_id: id,
          title: d.title,
          doc_type: d.doc_type,
          url: d.url,
          file_size_bytes: d.file_size_bytes ?? null,
        }))
      )
    }

    await db.from('product_relations').delete().eq('product_id', id)
    const relations = [
      ...input.related_product_ids.map((rid, idx) => ({
        product_id: id,
        related_product_id: rid,
        relation_type: 'related',
        sort_order: idx,
      })),
      ...input.recommended_accessory_ids.map((rid, idx) => ({
        product_id: id,
        related_product_id: rid,
        relation_type: 'recommended_accessory',
        sort_order: idx,
      })),
    ]
    if (relations.length > 0) {
      await db.from('product_relations').insert(relations)
    }

    const { status: savedStatus, notice } = await applyStatus(db, id, input.status, before.status, input.scheduled_publish_at)

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: before.price_gbp !== input.price_gbp ? 'product.price_updated' : 'product.updated',
      entityType: 'product',
      entityId: id,
      beforeData: before,
      afterData: {
        slug: input.slug,
        name: input.name,
        status: savedStatus,
        price_gbp: input.price_gbp,
      },
    })

    return NextResponse.json({ ok: true, status: savedStatus, notice })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update product.' }, { status: 500 })
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireAdminSession('products:publish')
    const { id } = await context.params
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { error } = await db
      .from('products')
      .update({ status: 'archived', updated_at: new Date().toISOString() })
      .eq('id', id)

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'product.archived',
      entityType: 'product',
      entityId: id,
      afterData: { status: 'archived' },
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to archive product.' }, { status: 500 })
  }
}
