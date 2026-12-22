import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { generateServiceReference } from '@/lib/customer/bikes'
import { recordRetentionEvent } from '@/lib/customer/peak-club'
import {
  PRIVATE_CUSTOMER_DOC_BUCKET,
  validateCustomerDocumentFile,
} from '@/lib/storage/customer-documents'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const createServiceSchema = z.object({
  service_date: z.string().trim().min(4).max(32),
  service_type: z.string().trim().min(1).max(120),
  service_provider: z.string().trim().min(1).max(160),
  work_performed: z.string().trim().min(1).max(2000),
  parts_replaced: z.string().trim().max(1000).optional().nullable(),
  service_notes: z.string().trim().max(2000).optional().nullable(),
})

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { customer } = await requireCustomerSession()
    const { id: bikeId } = await params
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: bike } = await db
      .from('customer_bikes')
      .select('id')
      .eq('id', bikeId)
      .eq('customer_id', customer.id)
      .maybeSingle()

    if (!bike) {
      return NextResponse.json({ ok: false, error: 'Bike not found.' }, { status: 404 })
    }

    const contentType = req.headers.get('content-type') || ''
    let rawPayload: unknown
    let receiptFile: File | null = null

    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData()
      const jsonText = form.get('payload')
      if (typeof jsonText !== 'string') {
        return NextResponse.json({ ok: false, error: 'Missing service payload.' }, { status: 400 })
      }
      rawPayload = JSON.parse(jsonText)
      const f = form.get('receiptFile')
      if (f instanceof File && f.size > 0) receiptFile = f
    } else {
      rawPayload = await req.json()
    }

    const parsed = createServiceSchema.safeParse(rawPayload)
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid service record.' },
        { status: 400 }
      )
    }

    if (receiptFile) {
      const v = validateCustomerDocumentFile(receiptFile)
      if (v.ok === false) {
        return NextResponse.json({ ok: false, error: v.error }, { status: 400 })
      }
    }

    const input = parsed.data
    const serviceRef = generateServiceReference()
    let documentId: string | null = null

    const { data: record, error } = await db
      .from('bike_service_records')
      .insert({
        service_reference: serviceRef,
        bike_id: bikeId,
        customer_id: customer.id,
        service_date: input.service_date,
        service_type: input.service_type,
        service_provider: input.service_provider,
        work_performed: input.work_performed,
        parts_replaced: input.parts_replaced ?? null,
        service_notes: input.service_notes ?? null,
        verification_status: receiptFile ? 'documentation_provided' : 'customer_submitted',
        recorded_by_type: 'customer',
        recorded_by_id: customer.id,
      })
      .select('*')
      .single()

    if (error || !record) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Failed to save service record.' },
        { status: 500 }
      )
    }

    if (receiptFile) {
      const safeName = receiptFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const storagePath = `services/${customer.id}/${bikeId}/${Date.now()}-${safeName}`
      const bytes = await receiptFile.arrayBuffer()
      const { error: upErr } = await db.storage
        .from(PRIVATE_CUSTOMER_DOC_BUCKET)
        .upload(storagePath, bytes, { contentType: receiptFile.type, upsert: false })
      if (!upErr) {
        const { data: doc } = await db
          .from('order_documents')
          .insert({
            customer_id: customer.id,
            bike_id: bikeId,
            service_record_id: record.id,
            doc_type: 'service_record',
            title: `${input.service_type} — ${input.service_provider}`,
            storage_bucket: PRIVATE_CUSTOMER_DOC_BUCKET,
            storage_path: storagePath,
            file_name: receiptFile.name,
            mime_type: receiptFile.type,
            file_size_bytes: receiptFile.size,
          })
          .select('id')
          .single()
        if (doc?.id) {
          documentId = doc.id
          await db
            .from('bike_service_records')
            .update({ document_id: documentId })
            .eq('id', record.id)
        }
      }
    }

    await recordRetentionEvent({
      customerId: customer.id,
      authUserId: customer.authUserId,
      email: customer.email,
      eventType: 'service_record_created',
      entityType: 'bike_service_record',
      entityId: record.id,
      metadata: { bikeId, serviceType: input.service_type },
    })

    return NextResponse.json(
      { ok: true, serviceRecord: { ...record, document_id: documentId } },
      { status: 201 }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to save service record.' }, { status: 500 })
  }
}
