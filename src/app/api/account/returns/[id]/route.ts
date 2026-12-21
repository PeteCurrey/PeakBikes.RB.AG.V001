import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import {
  PRIVATE_CUSTOMER_DOC_BUCKET,
  SIGNED_URL_TTL_SECONDS,
} from '@/lib/storage/customer-documents'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { customer } = await requireCustomerSession()
    const { id } = await context.params
    const parsedId = z.string().uuid().safeParse(id)
    if (!parsedId.success) {
      return NextResponse.json({ ok: false, error: 'Invalid return ID.' }, { status: 400 })
    }

    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: ret, error } = await db
      .from('order_returns')
      .select(
        `
        id, order_id, customer_id, return_number, status, reason, customer_notes,
        return_instructions, return_carrier, return_tracking_number,
        refund_amount_gbp, initiated_by_type, created_at, updated_at,
        orders ( id, order_number, customer_id, total_gbp, subtotal_gbp, status, payment_status ),
        order_return_items (
          id, order_item_id, qty_returned, disposition,
          order_items ( product_name, variant_title, sku, unit_price_gbp, line_total_gbp )
        ),
        order_return_events ( id, status, note, actor_type, created_at ),
        order_return_attachments ( id, file_name, mime_type, file_size_bytes, storage_path, created_at ),
        order_refunds ( id, amount_gbp, status, provider, provider_refund_id, reason, confirmed_at, created_at )
      `
      )
      .eq('id', parsedId.data)
      .maybeSingle()

    if (error || !ret) {
      return NextResponse.json({ ok: false, error: 'Return not found.' }, { status: 404 })
    }

    const ownerId = ret.customer_id ?? (ret.orders as any)?.customer_id ?? null
    if (ownerId !== customer.id) {
      return NextResponse.json({ ok: false, error: 'Return not found.' }, { status: 404 })
    }

    const attachmentsWithUrls = await Promise.all(
      ((ret.order_return_attachments as any[]) ?? []).map(async (att) => {
        const { data: signed } = await db.storage
          .from(PRIVATE_CUSTOMER_DOC_BUCKET)
          .createSignedUrl(att.storage_path, SIGNED_URL_TTL_SECONDS)
        return {
          id: att.id,
          fileName: att.file_name,
          mimeType: att.mime_type,
          fileSizeBytes: att.file_size_bytes,
          createdAt: att.created_at,
          signedUrl: signed?.signedUrl ?? null,
        }
      })
    )

    return NextResponse.json(
      {
        ok: true,
        returnRecord: {
          ...ret,
          attachments: attachmentsWithUrls,
        },
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load return.' }, { status: 500 })
  }
}
