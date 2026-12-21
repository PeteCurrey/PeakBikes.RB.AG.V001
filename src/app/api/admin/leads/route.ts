import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import {
  leadCommSchema,
  leadTaskSchema,
  leadUpdateSchema,
  validateLeadTransition,
} from '@/lib/admin/crm'
import { recordAuditLog } from '@/lib/admin/audit'

export async function GET() {
  try {
    await requireAdminSession('leads:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { data, error } = await db
      .from('leads')
      .select(
        `
        *,
        customers ( id, email, first_name, last_name, marketing_opt_in ),
        admin_users ( id, full_name, email ),
        lead_tasks ( id, title, due_at, is_completed ),
        lead_communications ( id, direction, channel, subject, body, created_at ),
        customer_quotes ( id, quote_number, status, total_gbp, created_at )
      `
      )
      .order('updated_at', { ascending: false })
      .limit(100)

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, leads: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load leads.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('leads:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const body = await req.json()

    // Sub-action: add task
    if (body?.action === 'add_task') {
      const parsed = leadTaskSchema.safeParse(body)
      if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid task.' }, { status: 400 })
      const { data: task, error } = await db
        .from('lead_tasks')
        .insert({
          lead_id: parsed.data.leadId,
          title: parsed.data.title,
          due_at: parsed.data.dueAt ?? null,
          assigned_to: parsed.data.assignedTo ?? profile.id,
          created_by: profile.id,
        })
        .select('*')
        .single()
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: 'lead.task_added',
        entityType: 'lead',
        entityId: parsed.data.leadId,
        afterData: { title: parsed.data.title },
      })
      return NextResponse.json({ ok: true, task })
    }

    // Sub-action: toggle task completion
    if (body?.action === 'complete_task' && body.taskId) {
      await db
        .from('lead_tasks')
        .update({ is_completed: true, completed_at: new Date().toISOString() })
        .eq('id', body.taskId)
      return NextResponse.json({ ok: true })
    }

    // Sub-action: log communication
    if (body?.action === 'add_comm') {
      const parsed = leadCommSchema.safeParse(body)
      if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid communication.' }, { status: 400 })
      const { data: comm, error } = await db
        .from('lead_communications')
        .insert({
          lead_id: parsed.data.leadId,
          direction: parsed.data.direction,
          channel: parsed.data.channel,
          subject: parsed.data.subject ?? null,
          body: parsed.data.body,
          actor_id: profile.id,
        })
        .select('*')
        .single()
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })
      return NextResponse.json({ ok: true, communication: comm })
    }

    // Default: update lead stage, assignment, priority, or won/lost outcome
    const parsed = leadUpdateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid lead update payload.' }, { status: 400 })
    }

    const input = parsed.data
    if (input.status) {
      validateLeadTransition({
        nextStatus: input.status,
        wonLostReason: input.wonLostReason,
      })
    }

    const { data: before } = await db
      .from('leads')
      .select('id, status, priority, assigned_to')
      .eq('id', input.leadId)
      .single()

    if (!before) return NextResponse.json({ ok: false, error: 'Lead not found.' }, { status: 404 })

    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (input.status !== undefined) patch.status = input.status
    if (input.priority !== undefined) patch.priority = input.priority
    if (input.assignedTo !== undefined) patch.assigned_to = input.assignedTo
    if (input.estimatedValueGbp !== undefined) patch.estimated_value_gbp = input.estimatedValueGbp
    if (input.nextFollowUpAt !== undefined) patch.next_follow_up_at = input.nextFollowUpAt
    if (input.wonLostReason !== undefined) patch.won_lost_reason = input.wonLostReason
    if (input.convertedOrderId !== undefined) {
      patch.converted_order_id = input.convertedOrderId
      patch.converted_at = new Date().toISOString()
    }

    const { data: updated, error } = await db
      .from('leads')
      .update(patch)
      .eq('id', input.leadId)
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'lead.updated',
      entityType: 'lead',
      entityId: input.leadId,
      beforeData: before,
      afterData: patch,
    })

    return NextResponse.json({ ok: true, lead: updated })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    if (err instanceof Error) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update lead.' }, { status: 500 })
  }
}
