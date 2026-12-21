import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import {
  assertCustomerOwnsDocument,
  PRIVATE_CUSTOMER_DOC_BUCKET,
  SIGNED_URL_TTL_SECONDS,
} from '@/lib/storage/customer-documents'

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { customer } = await requireCustomerSession()
    const { id } = await context.params
    const parsedId = z.string().uuid().safeParse(id)
    if (!parsedId.success) {
      return NextResponse.json({ ok: false, error: 'Invalid document ID.' }, { status: 400 })
    }

    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: doc, error } = await db
      .from('order_documents')
      .select('id, order_id, customer_id, storage_path, file_name, orders(customer_id)')
      .eq('id', parsedId.data)
      .maybeSingle()

    if (error || !doc) {
      return NextResponse.json({ ok: false, error: 'Document not found.' }, { status: 404 })
    }

    const ownerId = doc.customer_id ?? (doc.orders as any)?.customer_id ?? null
    try {
      assertCustomerOwnsDocument({
        documentCustomerId: ownerId,
        authenticatedCustomerId: customer.id,
      })
    } catch {
      return NextResponse.json({ ok: false, error: 'Forbidden.' }, { status: 403 })
    }

    const { data: signed, error: signErr } = await db.storage
      .from(PRIVATE_CUSTOMER_DOC_BUCKET)
      .createSignedUrl(doc.storage_path, SIGNED_URL_TTL_SECONDS)

    if (signErr || !signed?.signedUrl) {
      return NextResponse.json({ ok: false, error: 'Unable to generate download link.' }, { status: 500 })
    }

    return NextResponse.json(
      {
        ok: true,
        signedUrl: signed.signedUrl,
        fileName: doc.file_name,
        expiresInSeconds: SIGNED_URL_TTL_SECONDS,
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
    return NextResponse.json({ ok: false, error: 'Failed to load document.' }, { status: 500 })
  }
}
