import { NextResponse } from 'next/server'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import {
  ACTIVE_RETURN_STATUSES,
  computeReturnableQty,
  customerReturnCreateSchema,
  ELIGIBLE_RETURN_ORDER_STATUSES,
} from '@/lib/customer/services'
import { createCustomerNotification } from '@/lib/customer/notifications'
import {
  PRIVATE_CUSTOMER_DOC_BUCKET,
  validateCustomerDocumentFile,
} from '@/lib/storage/customer-documents'
import { recordAuditLog } from '@/lib/admin/audit'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data, error } = await db
      .from('order_returns')
      .select(
        `
        id, order_id, return_number, status, reason, customer_notes,
        return_instructions, return_carrier, return_tracking_number,
        refund_amount_gbp, initiated_by_type, created_at, updated_at,
        orders ( id, order_number, total_gbp, status, payment_status ),
        order_return_items (
          id, order_item_id, qty_returned, disposition,
          order_items ( product_name, variant_title, sku, unit_price_gbp )
        ),
        order_refunds ( id, amount_gbp, status, provider, provider_refund_id, confirmed_at, created_at )
      `
      )
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json(
      { ok: true, returns: data ?? [] },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load returns.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const contentType = req.headers.get('content-type') || ''
    let rawPayload: unknown = null
    let attachmentFile: File | null = null

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData()
      const itemsRaw = String(formData.get('items') || '[]')
      let parsedItems: unknown = []
      try {
        parsedItems = JSON.parse(itemsRaw)
      } catch {
        parsedItems = []
      }
      rawPayload = {
        orderId: formData.get('orderId'),
        reason: formData.get('reason'),
        customerNotes: formData.get('customerNotes'),
        items: parsedItems,
      }
      const maybeFile = formData.get('attachment')
      if (maybeFile && maybeFile instanceof File && maybeFile.size > 0) {
        attachmentFile = maybeFile
      }
    } else {
      rawPayload = await req.json().catch(() => null)
    }

    const parsed = customerReturnCreateSchema.safeParse(rawPayload)
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid return request.' },
        { status: 400 }
      )
    }

    if (attachmentFile) {
      const fileCheck = validateCustomerDocumentFile({
        name: attachmentFile.name,
        type: attachmentFile.type,
        size: attachmentFile.size,
      })
      if ('error' in fileCheck) {
        return NextResponse.json({ ok: false, error: fileCheck.error }, { status: 400 })
      }
    }

    // 1. Verify order ownership & eligibility server-side
    const { data: order } = await db
      .from('orders')
      .select(
        `
        id, order_number, customer_id, status, payment_status,
        order_items ( id, product_name, qty_ordered, qty_returned, line_kind, cancelled_at )
      `
      )
      .eq('id', parsed.data.orderId)
      .eq('customer_id', customer.id)
      .maybeSingle()

    if (!order) {
      return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 })
    }

    if (
      !ELIGIBLE_RETURN_ORDER_STATUSES.has(order.status) ||
      order.payment_status === 'unpaid' ||
      order.payment_status === 'failed'
    ) {
      return NextResponse.json(
        { ok: false, error: 'This order is not eligible for a return request.' },
        { status: 400 }
      )
    }

    // 2. Check existing active returns for this order to prevent duplicate over-returns
    const { data: existingReturns } = await db
      .from('order_returns')
      .select('id, status, order_return_items ( order_item_id, qty_returned )')
      .eq('order_id', order.id)

    const pendingByItem = new Map<string, number>()
    for (const r of existingReturns ?? []) {
      if (ACTIVE_RETURN_STATUSES.has(String(r.status))) {
        for (const ri of (r.order_return_items as any[]) ?? []) {
          pendingByItem.set(
            String(ri.order_item_id),
            (pendingByItem.get(String(ri.order_item_id)) ?? 0) + Number(ri.qty_returned ?? 0)
          )
        }
      }
    }

    const orderItemMap = new Map(
      ((order.order_items as any[]) ?? []).filter((i) => i.line_kind === 'product' && !i.cancelled_at).map((i) => [String(i.id), i])
    )

    for (const reqItem of parsed.data.items) {
      const line = orderItemMap.get(reqItem.orderItemId)
      if (!line) {
        return NextResponse.json(
          { ok: false, error: 'One or more selected items do not belong to this order.' },
          { status: 400 }
        )
      }
      const maxReturnable = computeReturnableQty({
        qtyOrdered: Number(line.qty_ordered),
        qtyReturned: Number(line.qty_returned ?? 0),
        pendingReturnQty: pendingByItem.get(reqItem.orderItemId) ?? 0,
      })
      if (reqItem.qty > maxReturnable) {
        return NextResponse.json(
          {
            ok: false,
            error: `Requested return quantity for ${line.product_name} exceeds available returnable quantity (${maxReturnable}).`,
          },
          { status: 400 }
        )
      }
    }

    // 3. Create return record (never auto-approves or lets customer set refund_amount_gbp)
    const returnNumber = `RET-${Date.now().toString().slice(-6)}`
    const { data: createdReturn, error: retErr } = await db
      .from('order_returns')
      .insert({
        order_id: order.id,
        customer_id: customer.id,
        return_number: returnNumber,
        status: 'submitted',
        reason: parsed.data.reason,
        customer_notes: parsed.data.customerNotes,
        refund_amount_gbp: 0,
        initiated_by_type: 'customer',
      })
      .select('*')
      .single()

    if (retErr || !createdReturn) {
      return NextResponse.json(
        { ok: false, error: retErr?.message ?? 'Failed to submit return request.' },
        { status: 500 }
      )
    }

    await db.from('order_return_items').insert(
      parsed.data.items.map((i) => ({
        return_id: createdReturn.id,
        order_item_id: i.orderItemId,
        qty_returned: i.qty,
        disposition: 'pending_inspection',
      }))
    )

    await db.from('order_return_events').insert({
      return_id: createdReturn.id,
      status: 'submitted',
      note: 'Return request submitted by customer.',
      actor_type: 'customer',
      actor_id: customer.id,
    })

    // 4. Optional private supporting photograph upload
    if (attachmentFile) {
      const validated = validateCustomerDocumentFile({
        name: attachmentFile.name,
        type: attachmentFile.type,
        size: attachmentFile.size,
      })
      if (!('error' in validated)) {
        const storagePath = `returns/${createdReturn.id}/${Date.now()}-${validated.safeFileName}`
        const buf = Buffer.from(await attachmentFile.arrayBuffer())
        const { error: upErr } = await db.storage
          .from(PRIVATE_CUSTOMER_DOC_BUCKET)
          .upload(storagePath, buf, { contentType: validated.mimeType, upsert: false })

        if (!upErr) {
          await db.from('order_return_attachments').insert({
            return_id: createdReturn.id,
            customer_id: customer.id,
            storage_bucket: PRIVATE_CUSTOMER_DOC_BUCKET,
            storage_path: storagePath,
            file_name: validated.safeFileName,
            mime_type: validated.mimeType,
            file_size_bytes: attachmentFile.size,
          })
        }
      }
    }

    await createCustomerNotification({
      customerId: customer.id,
      eventType: 'return.submitted',
      title: `Return ${returnNumber} submitted`,
      body: `We have received your return request for order ${order.order_number} and will review it shortly.`,
      actionUrl: `/account/returns/${createdReturn.id}`,
      entityType: 'order_return',
      entityId: createdReturn.id,
    })

    await recordAuditLog({
      actorId: null,
      actorEmail: customer.email,
      action: 'customer.return_submitted',
      entityType: 'order_return',
      entityId: createdReturn.id,
      afterData: { returnNumber, orderId: order.id, itemCount: parsed.data.items.length },
    })

    return NextResponse.json({ ok: true, returnRecord: createdReturn }, { status: 201 })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to submit return.' }, { status: 500 })
  }
}
