import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { customerTicketReplySchema } from '@/lib/customer/services'
import {
  PRIVATE_CUSTOMER_DOC_BUCKET,
  SIGNED_URL_TTL_SECONDS,
  validateCustomerDocumentFile,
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
      return NextResponse.json({ ok: false, error: 'Invalid ticket ID.' }, { status: 400 })
    }

    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: ticket, error } = await db
      .from('support_tickets')
      .select(
        `
        id, ticket_number, customer_id, order_id, return_id, subject, category,
        status, priority, description, created_at, updated_at,
        orders ( id, order_number ),
        order_returns ( id, return_number )
      `
      )
      .eq('id', parsedId.data)
      .eq('customer_id', customer.id)
      .maybeSingle()

    if (error || !ticket) {
      return NextResponse.json({ ok: false, error: 'Ticket not found.' }, { status: 404 })
    }

    // Strictly filter out internal admin notes (is_internal_note = false)
    const { data: messages } = await db
      .from('support_ticket_messages')
      .select('id, sender_type, body, attachment_path, attachment_name, attachment_mime_type, attachment_size_bytes, created_at')
      .eq('ticket_id', ticket.id)
      .eq('is_internal_note', false)
      .order('created_at', { ascending: true })

    const hydratedMessages = await Promise.all(
      (messages ?? []).map(async (m: any) => {
        let attachmentSignedUrl: string | null = null
        if (m.attachment_path) {
          const { data: signed } = await db.storage
            .from(PRIVATE_CUSTOMER_DOC_BUCKET)
            .createSignedUrl(m.attachment_path, SIGNED_URL_TTL_SECONDS)
          attachmentSignedUrl = signed?.signedUrl ?? null
        }
        return {
          id: m.id,
          senderType: m.sender_type,
          body: m.body,
          attachmentName: m.attachment_name,
          attachmentSignedUrl,
          createdAt: m.created_at,
        }
      })
    )

    return NextResponse.json(
      { ok: true, ticket, messages: hydratedMessages },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load ticket.' }, { status: 500 })
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { customer } = await requireCustomerSession()
    const { id } = await context.params
    const parsedId = z.string().uuid().safeParse(id)
    if (!parsedId.success) {
      return NextResponse.json({ ok: false, error: 'Invalid ticket ID.' }, { status: 400 })
    }

    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: ticket } = await db
      .from('support_tickets')
      .select('id, status')
      .eq('id', parsedId.data)
      .eq('customer_id', customer.id)
      .maybeSingle()

    if (!ticket) {
      return NextResponse.json({ ok: false, error: 'Ticket not found.' }, { status: 404 })
    }

    if (ticket.status === 'closed') {
      return NextResponse.json(
        { ok: false, error: 'This ticket is closed. Please open a new support request.' },
        { status: 400 }
      )
    }

    const contentType = req.headers.get('content-type') || ''
    let bodyText = ''
    let attachmentFile: File | null = null

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData()
      bodyText = String(formData.get('body') || '')
      const maybeFile = formData.get('attachment')
      if (maybeFile && maybeFile instanceof File && maybeFile.size > 0) {
        attachmentFile = maybeFile
      }
    } else {
      const json = await req.json().catch(() => null)
      bodyText = String(json?.body || '')
    }

    const parsed = customerTicketReplySchema.safeParse({ body: bodyText })
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid reply.' },
        { status: 400 }
      )
    }

    let attachmentMeta: {
      path: string
      name: string
      mimeType: string
      size: number
    } | null = null

    if (attachmentFile) {
      const fileCheck = validateCustomerDocumentFile({
        name: attachmentFile.name,
        type: attachmentFile.type,
        size: attachmentFile.size,
      })
      if ('error' in fileCheck) {
        return NextResponse.json({ ok: false, error: fileCheck.error }, { status: 400 })
      }
      const path = `support/${customer.id}/${Date.now()}-${fileCheck.safeFileName}`
      const buf = Buffer.from(await attachmentFile.arrayBuffer())
      const { error: upErr } = await db.storage
        .from(PRIVATE_CUSTOMER_DOC_BUCKET)
        .upload(path, buf, { contentType: fileCheck.mimeType, upsert: false })
      if (!upErr) {
        attachmentMeta = {
          path,
          name: fileCheck.safeFileName,
          mimeType: fileCheck.mimeType,
          size: attachmentFile.size,
        }
      }
    }

    const { data: msg, error: msgErr } = await db
      .from('support_ticket_messages')
      .insert({
        ticket_id: ticket.id,
        sender_type: 'customer',
        sender_id: customer.id,
        body: parsed.data.body,
        is_internal_note: false,
        attachment_path: attachmentMeta?.path ?? null,
        attachment_name: attachmentMeta?.name ?? null,
        attachment_mime_type: attachmentMeta?.mimeType ?? null,
        attachment_size_bytes: attachmentMeta?.size ?? null,
      })
      .select('id, sender_type, body, attachment_name, created_at')
      .single()

    if (msgErr || !msg) {
      return NextResponse.json(
        { ok: false, error: msgErr?.message ?? 'Failed to post reply.' },
        { status: 500 }
      )
    }

    await db
      .from('support_tickets')
      .update({
        status: ticket.status === 'pending_customer' ? 'open' : ticket.status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', ticket.id)

    return NextResponse.json({ ok: true, message: msg }, { status: 201 })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to send reply.' }, { status: 500 })
  }
}
