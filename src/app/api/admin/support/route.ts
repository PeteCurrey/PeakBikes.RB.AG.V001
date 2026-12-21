import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'

const createTicketSchema = z.object({
  customerId: z.string().uuid(),
  orderId: z.string().uuid().nullable().optional(),
  subject: z.string().trim().min(3).max(200),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
})

const updateTicketSchema = z.object({
  ticketId: z.string().uuid(),
  status: z.enum(['open', 'pending_customer', 'resolved', 'closed']).optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(),
  assignedTo: z.string().uuid().nullable().optional(),
})

export async function GET() {
  try {
    await requireAdminSession('leads:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { data, error } = await db
      .from('support_tickets')
      .select('*, customers ( email, first_name, last_name ), orders ( order_number )')
      .order('updated_at', { ascending: false })
      .limit(100)

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, tickets: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load support tickets.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('leads:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = createTicketSchema.safeParse(await req.json())
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid ticket payload.' }, { status: 400 })

    const ticketNumber = `SUP-${Date.now().toString().slice(-6)}`
    const { data, error } = await db
      .from('support_tickets')
      .insert({
        ticket_number: ticketNumber,
        customer_id: parsed.data.customerId,
        order_id: parsed.data.orderId ?? null,
        subject: parsed.data.subject,
        priority: parsed.data.priority,
        assigned_to: profile.id,
      })
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'support_ticket.created',
      entityType: 'support_ticket',
      entityId: data.id,
      afterData: { ticketNumber, subject: parsed.data.subject },
    })

    return NextResponse.json({ ok: true, ticket: data }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to create ticket.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('leads:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = updateTicketSchema.safeParse(await req.json())
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid ticket update.' }, { status: 400 })

    const { ticketId, ...updates } = parsed.data
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (updates.status !== undefined) patch.status = updates.status
    if (updates.priority !== undefined) patch.priority = updates.priority
    if (updates.assignedTo !== undefined) patch.assigned_to = updates.assignedTo

    const { data, error } = await db
      .from('support_tickets')
      .update(patch)
      .eq('id', ticketId)
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'support_ticket.updated',
      entityType: 'support_ticket',
      entityId: ticketId,
      afterData: patch,
    })

    return NextResponse.json({ ok: true, ticket: data })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update ticket.' }, { status: 500 })
  }
}
