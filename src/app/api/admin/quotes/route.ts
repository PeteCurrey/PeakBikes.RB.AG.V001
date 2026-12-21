import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { calculateQuoteTotalGbp, createQuoteSchema } from '@/lib/admin/crm'
import { recordAuditLog } from '@/lib/admin/audit'

export async function GET() {
  try {
    await requireAdminSession('leads:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { data, error } = await db
      .from('customer_quotes')
      .select('*, customers ( email, first_name, last_name ), leads ( lead_number )')
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, quotes: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load quotes.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('leads:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = createQuoteSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid quote payload.' }, { status: 400 })
    }

    const input = parsed.data
    const totalGbp = calculateQuoteTotalGbp(input.items)
    const quoteNumber = `QT-${Date.now().toString().slice(-6)}`

    const { data: quote, error } = await db
      .from('customer_quotes')
      .insert({
        quote_number: quoteNumber,
        customer_id: input.customerId,
        lead_id: input.leadId ?? null,
        status: 'draft',
        items: input.items,
        total_gbp: totalGbp,
        valid_until: input.validUntil ?? null,
        notes: input.notes ?? null,
        created_by: profile.id,
      })
      .select('*')
      .single()

    if (error || !quote) {
      return NextResponse.json({ ok: false, error: error?.message ?? 'Failed to create quote.' }, { status: 400 })
    }

    if (input.leadId) {
      await db
        .from('leads')
        .update({ status: 'quoted', estimated_value_gbp: totalGbp, updated_at: new Date().toISOString() })
        .eq('id', input.leadId)
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'quote.created',
      entityType: 'customer_quote',
      entityId: quote.id,
      afterData: { quoteNumber, totalGbp, leadId: input.leadId },
    })

    return NextResponse.json({ ok: true, quote }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to create quote.' }, { status: 500 })
  }
}

const patchQuoteSchema = z.object({
  quoteId: z.string().uuid(),
  status: z.enum(['draft', 'sent', 'accepted', 'expired', 'declined']),
})

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('leads:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = patchQuoteSchema.safeParse(await req.json())
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid quote status.' }, { status: 400 })

    const { data, error } = await db
      .from('customer_quotes')
      .update({ status: parsed.data.status })
      .eq('id', parsed.data.quoteId)
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'quote.status_updated',
      entityType: 'customer_quote',
      entityId: parsed.data.quoteId,
      afterData: { status: parsed.data.status },
    })

    return NextResponse.json({ ok: true, quote: data })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update quote.' }, { status: 500 })
  }
}
