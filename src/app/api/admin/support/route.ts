import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { adminTicketReplySchema } from '@/lib/customer/services'
import { createCustomerNotification } from '@/lib/customer/notifications'
import { recordAuditLog } from '@/lib/admin/audit'
import { computeSlaMet } from '@/lib/customer/benefits-rules'

const createTicketSchema = z.object({
  customerId: z.string().uuid(),
  orderId: z.string().uuid().nullable().optional(),
  subject: z.string().trim().min(3).max(200),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
})

const updateTicketSchema = z.object({
  ticketId: z.string().uuid(),
  status: z.enum(['open', 'in_progress', 'pending_customer', 'resolved', 'closed']).optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(),
  assignedTo: z.string().uuid().nullable().optional(),
})

export async function GET(req: Request) {
  try {
    await requireAdminSession('leads:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { searchParams } = new URL(req.url)
    const ticketId = searchParams.get('ticketId')?.trim()

    if (ticketId) {
      const parsedId = z.string().uuid().safeParse(ticketId)
      if (!parsedId.success) {
        return NextResponse.json({ ok: false, error: 'Invalid ticketId.' }, { status: 400 })
      }
      const { data: messages, error } = await db
        .from('support_ticket_messages')
        .select('*')
        .eq('ticket_id', parsedId.data)
        .order('created_at', { ascending: true })

      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
      return NextResponse.json({ ok: true, messages: messages ?? [] })
    }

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

    const body = await req.json().catch(() => null)

    // Staff reply or internal note on an existing ticket
    if (body?.action === 'reply') {
      const parsedReply = adminTicketReplySchema.safeParse(body)
      if (!parsedReply.success) {
        return NextResponse.json({ ok: false, error: 'Invalid reply payload.' }, { status: 400 })
      }

      const { data: ticket } = await db
        .from('support_tickets')
        .select('id, ticket_number, customer_id, status, created_at, first_responded_at, resolved_at, sla_target_hours')
        .eq('id', parsedReply.data.ticketId)
        .maybeSingle()

      if (!ticket) {
        return NextResponse.json({ ok: false, error: 'Ticket not found.' }, { status: 404 })
      }

      const { data: msg, error: msgErr } = await db
        .from('support_ticket_messages')
        .insert({
          ticket_id: ticket.id,
          sender_type: 'staff',
          sender_id: profile.id,
          body: parsedReply.data.body,
          is_internal_note: parsedReply.data.isInternalNote,
        })
        .select('*')
        .single()

      if (msgErr || !msg) {
        return NextResponse.json({ ok: false, error: msgErr?.message ?? 'Failed to post message.' }, { status: 500 })
      }

      const nextStatus =
        parsedReply.data.nextStatus ??
        (parsedReply.data.isInternalNote ? ticket.status : 'pending_customer')

      const nowIso = new Date().toISOString()
      const ticketPatch: Record<string, unknown> = {
        status: nextStatus,
        updated_at: nowIso,
      }
      if (!parsedReply.data.isInternalNote && !ticket.first_responded_at) {
        ticketPatch.first_responded_at = nowIso
        ticketPatch.sla_met = computeSlaMet(ticket.created_at, nowIso, ticket.sla_target_hours)
      }
      if (nextStatus === 'resolved' && !ticket.resolved_at) {
        ticketPatch.resolved_at = nowIso
      }

      await db
        .from('support_tickets')
        .update(ticketPatch)
        .eq('id', ticket.id)

      if (!parsedReply.data.isInternalNote) {
        await createCustomerNotification({
          customerId: ticket.customer_id,
          eventType: 'support.reply_received',
          title: `New reply on ticket ${ticket.ticket_number}`,
          body: 'Peak Bikes Support has responded to your enquiry.',
          actionUrl: `/account/support/${ticket.id}`,
          entityType: 'support_ticket',
          entityId: ticket.id,
        })
      }

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: parsedReply.data.isInternalNote ? 'support_ticket.internal_note' : 'support_ticket.replied',
        entityType: 'support_ticket',
        entityId: ticket.id,
        afterData: { nextStatus, isInternalNote: parsedReply.data.isInternalNote },
      })

      return NextResponse.json({ ok: true, message: msg }, { status: 201 })
    }

    const parsed = createTicketSchema.safeParse(body)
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
    const nowIso = new Date().toISOString()
    const patch: Record<string, unknown> = { updated_at: nowIso }
    if (updates.status !== undefined) {
      patch.status = updates.status
      if (updates.status === 'resolved') {
        patch.resolved_at = nowIso
      }
    }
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
