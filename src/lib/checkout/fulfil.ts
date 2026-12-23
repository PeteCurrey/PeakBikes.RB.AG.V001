import type { SupabaseClient } from '@supabase/supabase-js'
import { computeOrderStatusAfterFulfilment } from '@/lib/admin/orders'

export class FulfilError extends Error {}

/** Records items as sent or handed over, and takes them off the shelf. Work done has no stock to move. */
export async function fulfilOrderItems(
  db: SupabaseClient, order: any, wanted: { orderItemId: string; qtyToFulfil: number }[], actorId: string,
  details: { carrier?: string | null; trackingNumber?: string | null; notes?: string | null } = {}
): Promise<{ id: string; status: string; shipped: Array<[string, string]> }> {
  const items = ((order.order_items as any[]) ?? []).filter((item) => !item.cancelled_at)
  const lines = wanted.flatMap(({ orderItemId, qtyToFulfil }) => {
    const item = items.find((row) => row.id === orderItemId)
    const qty = item ? Math.min(item.qty_ordered - item.qty_fulfilled, qtyToFulfil) : 0
    return qty > 0 ? [{ item, qty }] : []
  })
  if (lines.length === 0) throw new FulfilError('There is nothing left to send in that choice.')
  const waiting = lines.find(({ item }) => item.supply === 'supplier')
  if (waiting) throw new FulfilError(`${waiting.item.product_name} has not arrived from the supplier yet. Book the delivery in first.`)

  const { data: fulfilment, error } = await db.from('order_fulfilments').insert({
    order_id: order.id, carrier: details.carrier ?? null, tracking_number: details.trackingNumber ?? null, notes: details.notes ?? null, fulfilled_by: actorId,
  }).select('id').single()
  if (error || !fulfilment) throw new Error(`order_fulfilments: ${error?.message}`)

  const shipped: Array<[string, string]> = []
  for (const { item, qty } of lines) {
    await db.from('order_fulfilment_items').insert({ fulfilment_id: fulfilment.id, order_item_id: item.id, qty_fulfilled: qty })
    await db.from('order_items').update({ qty_fulfilled: item.qty_fulfilled + qty }).eq('id', item.id)
    if (item.variant_id && item.location_id) {
      await db.rpc('release_variant_stock', {
        p_variant_id: item.variant_id, p_location_id: item.location_id, p_qty: qty, p_order_id: order.id, p_actor_id: actorId,
        p_actor_type: 'admin', p_idempotency_key: `fulfil_release:${fulfilment.id}:${item.variant_id}`,
      })
      await db.rpc('adjust_inventory_stock', {
        p_variant_id: item.variant_id, p_location_id: item.location_id, p_movement_type: 'stock_correction', p_qty_delta: -qty,
        p_reason: `Dispatched for order ${order.order_number}`, p_actor_id: actorId, p_reference_type: 'order', p_reference_id: order.id,
      })
    }
    item.qty_fulfilled += qty
    shipped.push([item.line_kind === 'product' ? `${item.product_name} (${item.variant_title})` : item.product_name, `× ${qty}`])
  }
  const status = computeOrderStatusAfterFulfilment(items.map((item) => ({ qtyOrdered: item.qty_ordered, qtyFulfilled: item.qty_fulfilled })))
  await db.from('orders').update({ status, updated_at: new Date().toISOString() }).eq('id', order.id)
  return { id: fulfilment.id, status, shipped }
}

const CANCEL_PROBLEMS: Record<string, string> = {
  order_not_open: 'This order can no longer be changed.',
  nothing_to_cancel: 'Those items are already cancelled.',
  already_sent: 'Something in that choice has been sent. Record a return instead.',
  work_started: 'The workshop has started on this bike. Change the work on the job sheet first.',
}

export interface CancelledItems { status: string; refund_gbp: number; booking_id: string | null; booking_cancelled: boolean; already_ordered: string[] }
/** Takes items off a paid order and says what to refund. */
export async function cancelOrderItems(db: SupabaseClient, orderId: string, itemIds: string[], actorId: string | null): Promise<CancelledItems> {
  const { data, error } = await db.rpc('cancel_order_items', { p_order_id: orderId, p_item_ids: itemIds, p_actor_id: actorId })
  if (error) {
    const known = Object.keys(CANCEL_PROBLEMS).find((key) => error.message.includes(key))
    if (known) throw new FulfilError(CANCEL_PROBLEMS[known])
    throw new Error(`cancel_order_items: ${error.message}`)
  }
  return data as CancelledItems
}
