import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import {
  computePoStatusFromItems,
  createPoSchema,
  receivePoSchema,
} from '@/lib/admin/inventory'
import { recordAuditLog } from '@/lib/admin/audit'

export async function GET() {
  try {
    await requireAdminSession('suppliers:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { data, error } = await db
      .from('purchase_orders')
      .select(
        `
        *,
        suppliers ( id, name, lead_time_days ),
        stock_locations ( id, code, name ),
        purchase_order_items (
          id, variant_id, qty_ordered, qty_received, qty_backordered, unit_cost_gbp,
          product_variants ( sku, title )
        )
      `
      )
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, purchaseOrders: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load purchase orders.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('suppliers:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = createPoSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Invalid purchase order payload.', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const input = parsed.data
    const poNumber = `PO-${Date.now().toString().slice(-6)}`
    const initialStatus = input.submitImmediately ? 'submitted' : 'draft'

    const { data: po, error } = await db
      .from('purchase_orders')
      .insert({
        po_number: poNumber,
        supplier_id: input.supplierId,
        location_id: input.locationId,
        status: initialStatus,
        expected_delivery_date: input.expectedDeliveryDate ?? null,
        notes: input.notes ?? null,
        created_by: profile.id,
        submitted_at: input.submitImmediately ? new Date().toISOString() : null,
      })
      .select('*')
      .single()

    if (error || !po) {
      return NextResponse.json({ ok: false, error: error?.message ?? 'Failed to create PO.' }, { status: 500 })
    }

    await db.from('purchase_order_items').insert(
      input.items.map((item) => ({
        purchase_order_id: po.id,
        variant_id: item.variantId,
        qty_ordered: item.qtyOrdered,
        unit_cost_gbp: item.unitCostGbp,
      }))
    )

    // Record incoming stock when submitted immediately
    if (input.submitImmediately) {
      for (const item of input.items) {
        const { data: existingLevel } = await db
          .from('inventory_levels')
          .select('id, incoming')
          .eq('variant_id', item.variantId)
          .eq('location_id', input.locationId)
          .maybeSingle()

        if (existingLevel) {
          await db
            .from('inventory_levels')
            .update({ incoming: existingLevel.incoming + item.qtyOrdered })
            .eq('id', existingLevel.id)
        } else {
          await db.from('inventory_levels').insert({
            variant_id: item.variantId,
            location_id: input.locationId,
            incoming: item.qtyOrdered,
          })
        }
      }
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'purchase_order.created',
      entityType: 'purchase_order',
      entityId: po.id,
      afterData: { poNumber, status: initialStatus, itemCount: input.items.length },
    })

    return NextResponse.json({ ok: true, purchaseOrder: po }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to create purchase order.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('suppliers:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const body = await req.json()

    // Action 1: Receive goods (supports partial deliveries & backorders)
    if (body?.action === 'receive') {
      const parsed = receivePoSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json({ ok: false, error: 'Invalid goods-received payload.' }, { status: 400 })
      }

      const { purchaseOrderId, receipts } = parsed.data
      const { data: po } = await db
        .from('purchase_orders')
        .select('*, purchase_order_items(*)')
        .eq('id', purchaseOrderId)
        .single()

      if (!po || po.status === 'cancelled' || po.status === 'received') {
        return NextResponse.json({ ok: false, error: 'Purchase order cannot receive goods.' }, { status: 400 })
      }

      for (const rec of receipts) {
        const line = (po.purchase_order_items as any[]).find((i) => i.id === rec.itemId)
        if (!line) continue
        const remaining = Math.max(0, line.qty_ordered - line.qty_received)
        const qtyAccepted = Math.min(remaining, rec.qtyToReceive)
        if (qtyAccepted <= 0) continue

        await db
          .from('purchase_order_items')
          .update({ qty_received: line.qty_received + qtyAccepted })
          .eq('id', line.id)

        // Update inventory through the movement ledger RPC
        await db.rpc('adjust_inventory_stock', {
          p_variant_id: line.variant_id,
          p_location_id: po.location_id,
          p_movement_type: 'goods_received',
          p_qty_delta: qtyAccepted,
          p_reason: `PO ${po.po_number} goods received`,
          p_actor_id: profile.id,
          p_reference_type: 'purchase_order',
          p_reference_id: po.id,
        })

        // Decrement incoming stock
        const { data: lvl } = await db
          .from('inventory_levels')
          .select('id, incoming')
          .eq('variant_id', line.variant_id)
          .eq('location_id', po.location_id)
          .maybeSingle()

        if (lvl) {
          await db
            .from('inventory_levels')
            .update({ incoming: Math.max(0, lvl.incoming - qtyAccepted) })
            .eq('id', lvl.id)
        }

        // Record historical supplier cost
        await db.from('supplier_cost_history').insert({
          supplier_id: po.supplier_id,
          variant_id: line.variant_id,
          cost_gbp: line.unit_cost_gbp,
          purchase_order_id: po.id,
        })

        line.qty_received += qtyAccepted
      }

      const nextStatus = computePoStatusFromItems(
        (po.purchase_order_items as any[]).map((i) => ({
          qtyOrdered: i.qty_ordered,
          qtyReceived: i.qty_received,
        }))
      )

      await db
        .from('purchase_orders')
        .update({
          status: nextStatus,
          closed_at: nextStatus === 'received' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', po.id)

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: 'purchase_order.goods_received',
        entityType: 'purchase_order',
        entityId: po.id,
        afterData: { poNumber: po.po_number, status: nextStatus, receipts },
      })

      return NextResponse.json({ ok: true, status: nextStatus })
    }

    // Action 2: Submit or Cancel PO
    const { purchaseOrderId, action } = body as { purchaseOrderId?: string; action?: 'submit' | 'cancel' }
    if (!purchaseOrderId || !action) {
      return NextResponse.json({ ok: false, error: 'Missing purchaseOrderId or action.' }, { status: 400 })
    }

    const nextStatus = action === 'submit' ? 'submitted' : 'cancelled'
    await db
      .from('purchase_orders')
      .update({
        status: nextStatus,
        submitted_at: action === 'submit' ? new Date().toISOString() : undefined,
        updated_at: new Date().toISOString(),
      })
      .eq('id', purchaseOrderId)

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: `purchase_order.${action}`,
      entityType: 'purchase_order',
      entityId: purchaseOrderId,
      afterData: { status: nextStatus },
    })

    return NextResponse.json({ ok: true, status: nextStatus })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Purchase order update failed.' }, { status: 500 })
  }
}
