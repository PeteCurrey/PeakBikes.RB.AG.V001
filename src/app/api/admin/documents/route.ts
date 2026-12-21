import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'
import {
  buildPrivateDocumentPath,
  customerDocUploadSchema,
  PRIVATE_CUSTOMER_DOC_BUCKET,
  SIGNED_URL_TTL_SECONDS,
  validateCustomerDocumentFile,
} from '@/lib/storage/customer-documents'

export async function GET(req: Request) {
  try {
    await requireAdminSession('orders:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { searchParams } = new URL(req.url)
    const documentId = searchParams.get('id')?.trim()
    const orderId = searchParams.get('orderId')?.trim()

    if (documentId) {
      const { data: doc, error } = await db
        .from('order_documents')
        .select('*')
        .eq('id', documentId)
        .single()

      if (error || !doc) {
        return NextResponse.json({ ok: false, error: 'Document not found.' }, { status: 404 })
      }

      const { data: signed, error: signErr } = await db.storage
        .from(PRIVATE_CUSTOMER_DOC_BUCKET)
        .createSignedUrl(doc.storage_path, SIGNED_URL_TTL_SECONDS)

      if (signErr || !signed?.signedUrl) {
        return NextResponse.json(
          { ok: false, error: signErr?.message ?? 'Failed to generate signed URL.' },
          { status: 500 }
        )
      }

      return NextResponse.json(
        {
          ok: true,
          document: doc,
          signedUrl: signed.signedUrl,
          expiresInSeconds: SIGNED_URL_TTL_SECONDS,
        },
        { headers: { 'Cache-Control': 'private, no-store' } }
      )
    }

    let query = db
      .from('order_documents')
      .select('id, order_id, customer_id, doc_type, file_name, mime_type, file_size_bytes, created_at')
      .order('created_at', { ascending: false })
      .limit(100)

    if (orderId) query = query.eq('order_id', orderId)

    const { data, error } = await query
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })

    return NextResponse.json(
      { ok: true, documents: data ?? [] },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load documents.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('orders:fulfil')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const formData = await req.formData()
    const file = formData.get('file')
    const parsedMeta = customerDocUploadSchema.safeParse({
      orderId: formData.get('orderId'),
      customerId: formData.get('customerId') || null,
      docType: formData.get('docType'),
    })

    if (!parsedMeta.success) {
      return NextResponse.json({ ok: false, error: 'Invalid document metadata.' }, { status: 400 })
    }
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'Document file is required.' }, { status: 400 })
    }

    const validatedFile = validateCustomerDocumentFile({
      name: file.name,
      type: file.type,
      size: file.size,
    })
    if ('error' in validatedFile) {
      return NextResponse.json({ ok: false, error: validatedFile.error }, { status: 400 })
    }

    const { data: order } = await db
      .from('orders')
      .select('id, customer_id')
      .eq('id', parsedMeta.data.orderId)
      .single()

    if (!order) {
      return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 })
    }

    const storagePath = buildPrivateDocumentPath({
      orderId: order.id,
      docType: parsedMeta.data.docType,
      safeFileName: validatedFile.safeFileName,
    })
    const buffer = Buffer.from(await file.arrayBuffer())

    const { error: uploadError } = await db.storage
      .from(PRIVATE_CUSTOMER_DOC_BUCKET)
      .upload(storagePath, buffer, {
        contentType: validatedFile.mimeType,
        upsert: false,
      })

    if (uploadError) {
      return NextResponse.json({ ok: false, error: uploadError.message }, { status: 500 })
    }

    const { data: docRow, error: insertErr } = await db
      .from('order_documents')
      .insert({
        order_id: order.id,
        customer_id: parsedMeta.data.customerId ?? order.customer_id ?? null,
        doc_type: parsedMeta.data.docType,
        storage_bucket: PRIVATE_CUSTOMER_DOC_BUCKET,
        storage_path: storagePath,
        file_name: validatedFile.safeFileName,
        mime_type: validatedFile.mimeType,
        file_size_bytes: file.size,
        uploaded_by: profile.id,
      })
      .select('*')
      .single()

    if (insertErr || !docRow) {
      await db.storage.from(PRIVATE_CUSTOMER_DOC_BUCKET).remove([storagePath])
      return NextResponse.json(
        { ok: false, error: insertErr?.message ?? 'Failed to record document.' },
        { status: 500 }
      )
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'order_document.uploaded',
      entityType: 'order_document',
      entityId: docRow.id,
      afterData: { orderId: order.id, docType: parsedMeta.data.docType, storagePath },
    })

    return NextResponse.json({ ok: true, document: docRow }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Document upload failed.' }, { status: 500 })
  }
}
