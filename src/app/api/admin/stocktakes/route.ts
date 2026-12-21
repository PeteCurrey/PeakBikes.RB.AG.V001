import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'

const createStocktakeSchema = z.object({
  locationId: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  variantIds: z.array(z.string().uuid()).optional(),
  notes: z.string().trim().optional(),
})

const submitStocktakeSchema = z.object({
  stocktakeId: z.string().uuid(),
  counts: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        countedQty: z.coerce.number().int().min(0),
        notes: z.string().trim().optional(),
      })
    )
    .min(1),
})

export async function GET() {
  try {
    await requireAdminSession('inventory:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { data, error } = await db
      .from('stocktakes')
      .select(
        `
        *,
        stock_locations ( code, name ),
        stocktake_items ( id, variant_id, system_qty, counted_qty, discrepancy, product_variants ( sku, title ) )
      `
      )
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, stocktakes: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load stocktakes.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('inventory:adjust')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = createStocktakeSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid stocktake payload.' }, { status: 400 })
    }

    const { locationId, title, variantIds, notes } = parsed.data
    const { data: session, error } = await db
      .from('stocktakes')
      .insert({
        location_id: locationId,
        title,
        status: 'in_progress',
        notes: notes ?? null,
        created_by: profile.id,
      })
      .select('*')
      .single()

    if (error || !session) {
      return NextResponse.json({ ok: false, error: error?.message ?? 'Failed to create stocktake.' }, { status: 500 })
    }

    let levelQuery = db
      .from('inventory_levels')
      .select('variant_id, on_hand')
      .eq('location_id', locationId)
    if (variantIds && variantIds.length > 0) {
      levelQuery = levelQuery.in('variant_id', variantIds)
    }

    const { data: levels } = await levelQuery
    if (levels && levels.length > 0) {
      await db.from('stocktake_items').insert(
        levels.map((l: any) => ({
          stocktake_id: session.id,
          variant_id: l.variant_id,
          system_qty: l.on_hand,
        }))
      )
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'stocktake.created',
      entityType: 'stocktake',
      entityId: session.id,
      afterData: { title, locationId, itemCount: levels?.length ?? 0 },
    })

    return NextResponse.json({ ok: true, stocktake: session }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to create stocktake.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('inventory:adjust')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = submitStocktakeSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid stocktake submission.' }, { status: 400 })
    }

    const { stocktakeId, counts } = parsed.data
    const { data: session } = await db
      .from('stocktakes')
      .select('*')
      .eq('id', stocktakeId)
      .single()

    if (!session || session.status === 'submitted') {
      return NextResponse.json({ ok: false, error: 'Stocktake not found or already submitted.' }, { status: 400 })
    }

    let adjustmentsApplied = 0
    for (const item of counts) {
      const { data: stItem } = await db
        .from('stocktake_items')
        .select('id, system_qty')
        .eq('stocktake_id', stocktakeId)
        .eq('variant_id', item.variantId)
        .maybeSingle()

      const systemQty = stItem?.system_qty ?? 0
      const delta = item.countedQty - systemQty

      if (stItem) {
        await db
          .from('stocktake_items')
          .update({ counted_qty: item.countedQty, notes: item.notes ?? null })
          .eq('id', stItem.id)
      }

      if (delta !== 0) {
        await db.rpc('adjust_inventory_stock', {
          p_variant_id: item.variantId,
          p_location_id: session.location_id,
          p_movement_type: 'stocktake_adjustment',
          p_qty_delta: delta,
          p_reason: `Stocktake "${session.title}" discrepancy (${systemQty} -> ${item.countedQty})`,
          p_actor_id: profile.id,
          p_reference_type: 'stocktake',
          p_reference_id: stocktakeId,
        })
        adjustmentsApplied++
      }
    }

    await db
      .from('stocktakes')
      .update({
        status: 'submitted',
        submitted_by: profile.id,
        submitted_at: new Date().toISOString(),
      })
      .eq('id', stocktakeId)

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'stocktake.submitted',
      entityType: 'stocktake',
      entityId: stocktakeId,
      afterData: { countsRecorded: counts.length, adjustmentsApplied },
    })

    return NextResponse.json({ ok: true, adjustmentsApplied })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to submit stocktake.' }, { status: 500 })
  }
}
