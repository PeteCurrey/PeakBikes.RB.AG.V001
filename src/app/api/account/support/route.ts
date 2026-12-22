import { NextResponse } from 'next/server'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { customerTicketCreateSchema } from '@/lib/customer/services'
import { createCustomerNotification } from '@/lib/customer/notifications'
import {
  PRIVATE_CUSTOMER_DOC_BUCKET,
  validateCustomerDocumentFile,
} from '@/lib/storage/customer-documents'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { getCustomerEntitlementContext } from '@/lib/customer/entitlements'
import {
  classifyPrioritySupportTicket,
  hasCustomerBenefitEntitlement,
  loadActiveBenefitsConfig,
  recordMemberBenefitUsage,
} from '@/lib/customer/benefits'

export async function GET() {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data, error } = await db
      .from('support_tickets')
      .select(
        `
        id, ticket_number, subject, category, status, priority, order_id, return_id,
        membership_tier, is_priority_club, sla_target_hours, first_responded_at, resolved_at, sla_met,
        created_at, updated_at,
        orders ( order_number ),
        order_returns ( return_number )
      `
      )
      .eq('customer_id', customer.id)
      .order('updated_at', { ascending: false })
      .limit(50)

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json(
      { ok: true, tickets: data ?? [] },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load support tickets.' }, { status: 500 })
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
      rawPayload = {
        subject: formData.get('subject'),
        category: formData.get('category'),
        priority: formData.get('priority') || 'normal',
        description: formData.get('description'),
        orderId: formData.get('orderId') || null,
        returnId: formData.get('returnId') || null,
      }
      const maybeFile = formData.get('attachment')
      if (maybeFile && maybeFile instanceof File && maybeFile.size > 0) {
        attachmentFile = maybeFile
      }
    } else {
      rawPayload = await req.json().catch(() => null)
    }

    const parsed = customerTicketCreateSchema.safeParse(rawPayload)
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid support request.' },
        { status: 400 }
      )
    }

    // Verify optional orderId / returnId ownership to prevent cross-customer linking (IDOR)
    if (parsed.data.orderId) {
      const { data: ord } = await db
        .from('orders')
        .select('id')
        .eq('id', parsed.data.orderId)
        .eq('customer_id', customer.id)
        .maybeSingle()
      if (!ord) {
        return NextResponse.json({ ok: false, error: 'Referenced order not found.' }, { status: 404 })
      }
    }

    if (parsed.data.returnId) {
      const { data: ret } = await db
        .from('order_returns')
        .select('id')
        .eq('id', parsed.data.returnId)
        .eq('customer_id', customer.id)
        .maybeSingle()
      if (!ret) {
        return NextResponse.json({ ok: false, error: 'Referenced return not found.' }, { status: 404 })
      }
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
      attachmentMeta = {
        path: `support/${customer.id}/${Date.now()}-${fileCheck.safeFileName}`,
        name: fileCheck.safeFileName,
        mimeType: fileCheck.mimeType,
        size: attachmentFile.size,
      }
    }

    const [entitlementCtx, benefitsConfig] = await Promise.all([
      getCustomerEntitlementContext(customer),
      loadActiveBenefitsConfig(),
    ])
    const classification = classifyPrioritySupportTicket(
      hasCustomerBenefitEntitlement(entitlementCtx, 'priority_support'),
      parsed.data.priority,
      benefitsConfig.slaConfigs
    )

    const ticketNumber = `SUP-${Date.now().toString().slice(-6)}`
    const { data: ticket, error } = await db
      .from('support_tickets')
      .insert({
        ticket_number: ticketNumber,
        customer_id: customer.id,
        order_id: parsed.data.orderId ?? null,
        return_id: parsed.data.returnId ?? null,
        subject: parsed.data.subject,
        category: parsed.data.category,
        priority: classification.priority,
        membership_tier: classification.membershipTier,
        is_priority_club: classification.isPriorityClub,
        sla_target_hours: classification.slaTargetHours,
        description: parsed.data.description,
        status: 'open',
      })
      .select('*')
      .single()

    if (error || !ticket) {
      return NextResponse.json(
        { ok: false, error: error?.message ?? 'Failed to create support ticket.' },
        { status: 500 }
      )
    }

    if (classification.isPriorityClub) {
      await recordMemberBenefitUsage({
        customerId: customer.id,
        subscriptionId: entitlementCtx.subscription?.id ?? null,
        ticketId: ticket.id,
        benefitKey: 'priority_support',
        metadata: {
          slaTargetHours: classification.slaTargetHours,
          priority: classification.priority,
        },
      })
    }

    if (attachmentFile && attachmentMeta) {
      const buf = Buffer.from(await attachmentFile.arrayBuffer())
      const { error: upErr } = await db.storage
        .from(PRIVATE_CUSTOMER_DOC_BUCKET)
        .upload(attachmentMeta.path, buf, { contentType: attachmentMeta.mimeType, upsert: false })
      if (upErr) attachmentMeta = null
    }

    await db.from('support_ticket_messages').insert({
      ticket_id: ticket.id,
      sender_type: 'customer',
      sender_id: customer.id,
      body: parsed.data.description,
      is_internal_note: false,
      attachment_path: attachmentMeta?.path ?? null,
      attachment_name: attachmentMeta?.name ?? null,
      attachment_mime_type: attachmentMeta?.mimeType ?? null,
      attachment_size_bytes: attachmentMeta?.size ?? null,
    })

    await createCustomerNotification({
      customerId: customer.id,
      eventType: 'support.ticket_created',
      title: `Support ticket ${ticketNumber} opened`,
      body: `Our Peak Bikes support team has received your enquiry: ${parsed.data.subject}`,
      actionUrl: `/account/support/${ticket.id}`,
      entityType: 'support_ticket',
      entityId: ticket.id,
    })

    return NextResponse.json({ ok: true, ticket }, { status: 201 })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to create support ticket.' }, { status: 500 })
  }
}
