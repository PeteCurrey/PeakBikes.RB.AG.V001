import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { adjustmentInputSchema } from '@/lib/admin/inventory'
import { recordAuditLog } from '@/lib/admin/audit'

export async function GET(req: Request) {
  try {
    const { profile } = await requireAdminSession('inventory:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { searchParams } = new URL(req.url)
    const locationId = searchParams.get('location_id')?.trim()
    const sku = searchParams.get('sku')?.trim()
    const brandId = searchParams.get('brand_id')?.trim()
    const categoryId = searchParams.get('category_id')?.trim()

    let levelQuery = db
      .from('inventory_levels')
      .select(
        `
        id, variant_id, location_id, on_hand, reserved, incoming, damaged, quarantined,
        available_to_sell, reorder_point, reorder_quantity, last_counted_at, updated_at,
        stock_locations ( id, code, name ),
        product_variants (
          id, sku, title, price_gbp, cost_price_gbp,
          products ( id, name, slug, brand_id, category_id, brands!products_brand_id_fkey ( id, name ), categories!products_category_id_fkey ( id, name ) )
        )
      `
      )
      .order('updated_at', { ascending: false })
      .limit(250)

    if (locationId) levelQuery = levelQuery.eq('location_id', locationId)

    const [levelsRes, movementsRes, locationsRes] = await Promise.all([
      levelQuery,
      db
        .from('inventory_movements')
        .select(
          `
          id, movement_type, bucket, qty_before, qty_change, qty_after, reason, reference_type, reference_id, created_at,
          product_variants ( sku, title ),
          stock_locations ( code, name ),
          admin_users ( email, full_name )
        `
        )
        .order('created_at', { ascending: false })
        .limit(50),
      db.from('stock_locations').select('*').eq('is_active', true).order('name'),
    ])

    if (levelsRes.error) {
      return NextResponse.json({ ok: false, error: levelsRes.error.message }, { status: 500 })
    }

    const canReadCost = hasPermission(profile.permissions, 'products:cost_read')

    let levels = (levelsRes.data ?? []).filter((row: any) => {
      const v = row.product_variants
      const p = v?.products
      if (sku && !v?.sku?.toLowerCase().includes(sku.toLowerCase())) return false
      if (brandId && p?.brand_id !== brandId) return false
      if (categoryId && p?.category_id !== categoryId) return false
      return true
    })

    if (!canReadCost) {
      levels = levels.map((row: any) => {
        if (!row.product_variants) return row
        const { cost_price_gbp: _omitted, ...restVar } = row.product_variants
        return { ...row, product_variants: restVar }
      })
    }

    return NextResponse.json({
      ok: true,
      levels,
      movements: movementsRes.data ?? [],
      locations: locationsRes.data ?? [],
      canReadCost,
    })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load inventory.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('inventory:adjust')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const parsed = adjustmentInputSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Invalid adjustment payload.', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const input = parsed.data
    const { data, error } = await db.rpc('adjust_inventory_stock', {
      p_variant_id: input.variantId,
      p_location_id: input.locationId,
      p_movement_type: input.movementType,
      p_qty_delta: input.qtyDelta,
      p_reason: input.reason,
      p_actor_id: profile.id,
      p_reference_type: 'manual',
      p_reference_id: input.referenceId ?? null,
    })

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 400 })
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: `inventory.${input.movementType}`,
      entityType: 'inventory_level',
      entityId: input.variantId,
      afterData: {
        locationId: input.locationId,
        qtyDelta: input.qtyDelta,
        reason: input.reason,
      },
    })

    return NextResponse.json({ ok: true, level: data })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Adjustment failed.' }, { status: 500 })
  }
}
