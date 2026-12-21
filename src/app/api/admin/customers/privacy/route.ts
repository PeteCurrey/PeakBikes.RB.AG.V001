import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { consentSchema, privacyRequestSchema } from '@/lib/admin/crm'
import { recordAuditLog } from '@/lib/admin/audit'

export async function GET(req: Request) {
  try {
    await requireAdminSession('customers:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { searchParams } = new URL(req.url)
    const exportCustomerId = searchParams.get('export_customer_id')?.trim()

    if (exportCustomerId) {
      const [custRes, inqRes, leadRes, quoteRes, consRes, ordRes, tickRes, revRes] =
        await Promise.all([
          db.from('customers').select('*').eq('id', exportCustomerId).single(),
          db.from('inquiries').select('*').eq('customer_id', exportCustomerId),
          db
            .from('leads')
            .select('*, lead_communications(*), lead_tasks(*)')
            .eq('customer_id', exportCustomerId),
          db.from('customer_quotes').select('*').eq('customer_id', exportCustomerId),
          db.from('customer_consents').select('*').eq('customer_id', exportCustomerId),
          db
            .from('orders')
            .select('*, order_items(*), order_payments(*), order_refunds(*)')
            .eq('customer_id', exportCustomerId),
          db.from('support_tickets').select('*').eq('customer_id', exportCustomerId),
          db.from('product_reviews').select('*').eq('customer_id', exportCustomerId),
        ])

      if (!custRes.data) {
        return NextResponse.json({ ok: false, error: 'Customer not found.' }, { status: 404 })
      }

      return NextResponse.json({
        ok: true,
        exportBundle: {
          exportedAt: new Date().toISOString(),
          customer: custRes.data,
          orders: ordRes.data ?? [],
          supportTickets: tickRes.data ?? [],
          reviews: revRes.data ?? [],
          inquiries: inqRes.data ?? [],
          leads: leadRes.data ?? [],
          quotations: quoteRes.data ?? [],
          consents: consRes.data ?? [],
        },
      })
    }

    const { data, error } = await db
      .from('customer_privacy_requests')
      .select('*, customers(email, first_name, last_name)')
      .order('requested_at', { ascending: false })
      .limit(100)

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, requests: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load privacy data.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('customers:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const body = await req.json()

    if (body?.action === 'consent') {
      const parsed = consentSchema.safeParse(body)
      if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid consent payload.' }, { status: 400 })

      const now = new Date().toISOString()
      const { data, error } = await db
        .from('customer_consents')
        .insert({
          customer_id: parsed.data.customerId,
          purpose: parsed.data.purpose,
          channel: parsed.data.channel,
          source: parsed.data.source,
          status: parsed.data.status,
          granted_at: parsed.data.status === 'granted' ? now : null,
          withdrawn_at: parsed.data.status === 'withdrawn' ? now : null,
          recorded_by: profile.id,
        })
        .select('*')
        .single()

      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

      if (parsed.data.purpose === 'marketing_email') {
        await db
          .from('customers')
          .update({
            marketing_opt_in: parsed.data.status === 'granted',
            consent_recorded_at: now,
            consent_source: parsed.data.source,
            updated_at: now,
          })
          .eq('id', parsed.data.customerId)
      }

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: `customer.consent_${parsed.data.status}`,
        entityType: 'customer',
        entityId: parsed.data.customerId,
        afterData: { purpose: parsed.data.purpose, source: parsed.data.source },
      })

      return NextResponse.json({ ok: true, consent: data })
    }

    const parsed = privacyRequestSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid privacy request.' }, { status: 400 })

    const { data: reqRow, error } = await db
      .from('customer_privacy_requests')
      .insert({
        customer_id: parsed.data.customerId,
        request_type: parsed.data.requestType,
        status: 'pending',
        notes: parsed.data.notes ?? null,
        processed_by: profile.id,
      })
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: `customer.privacy_${parsed.data.requestType}_requested`,
      entityType: 'customer_privacy_request',
      entityId: reqRow.id,
      afterData: { customerId: parsed.data.customerId },
    })

    return NextResponse.json({ ok: true, request: reqRow }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Privacy operation failed.' }, { status: 500 })
  }
}

const completeErasureSchema = z.object({
  requestId: z.string().uuid(),
  action: z.enum(['complete_erasure', 'reject']),
  notes: z.string().trim().max(400).optional(),
})

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('customers:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = completeErasureSchema.safeParse(await req.json())
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 })

    const { data: privReq } = await db
      .from('customer_privacy_requests')
      .select('*')
      .eq('id', parsed.data.requestId)
      .single()

    if (!privReq || privReq.status === 'completed') {
      return NextResponse.json({ ok: false, error: 'Privacy request not found or already completed.' }, { status: 400 })
    }

    const now = new Date().toISOString()

    if (parsed.data.action === 'complete_erasure' && privReq.request_type === 'erasure') {
      // Anonymise customer PII while preserving statutory financial/order records & consent audit evidence
      const anonEmail = `erased-${privReq.customer_id.slice(0, 8)}@redacted.local`
      await db
        .from('customers')
        .update({
          email: anonEmail,
          first_name: 'Redacted',
          last_name: 'Customer',
          phone: null,
          marketing_opt_in: false,
          notes: 'PII erased per UK GDPR request; financial/order records retained per statutory obligation.',
          updated_at: now,
        })
        .eq('id', privReq.customer_id)

      await db
        .from('inquiries')
        .update({ name: 'Redacted', email: anonEmail })
        .eq('customer_id', privReq.customer_id)
    }

    await db
      .from('customer_privacy_requests')
      .update({
        status: parsed.data.action === 'reject' ? 'rejected' : 'completed',
        completed_at: now,
        processed_by: profile.id,
        notes: parsed.data.notes ?? privReq.notes,
      })
      .eq('id', privReq.id)

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: `customer.privacy_${parsed.data.action}`,
      entityType: 'customer_privacy_request',
      entityId: privReq.id,
      afterData: { customerId: privReq.customer_id },
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to process privacy request.' }, { status: 500 })
  }
}
