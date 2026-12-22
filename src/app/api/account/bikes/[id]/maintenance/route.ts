import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { addDaysIsoDate, computeMaintenanceTaskStatus } from '@/lib/customer/bikes'
import { recordRetentionEvent } from '@/lib/customer/peak-club'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(160),
  category: z.enum(['general', 'suspension', 'drivetrain', 'brakes', 'wheels']).default('general'),
  interval_days: z.coerce.number().int().min(1).max(1825).default(90),
  next_due_at: z.string().trim().max(32).optional().nullable(),
})

const completeTaskSchema = z.object({
  task_id: z.string().uuid(),
  completed_at: z.string().trim().min(4).max(32),
  completion_notes: z.string().trim().max(1000).optional().nullable(),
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

    const parsed = createTaskSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid maintenance task.' },
        { status: 400 }
      )
    }

    const input = parsed.data
    const todayIso = new Date().toISOString().slice(0, 10)
    const nextDueAt = input.next_due_at || addDaysIsoDate(todayIso, input.interval_days)
    const status = computeMaintenanceTaskStatus(nextDueAt, null)

    const { data: task, error } = await db
      .from('bike_maintenance_tasks')
      .insert({
        bike_id: bikeId,
        customer_id: customer.id,
        title: input.title,
        category: input.category,
        guidance_source: 'general_recommendation',
        interval_days: input.interval_days,
        next_due_at: nextDueAt,
        status,
      })
      .select('*')
      .single()

    if (error || !task) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Failed to create maintenance task.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ ok: true, task }, { status: 201 })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to create task.' }, { status: 500 })
  }
}

export async function PATCH(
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

    const parsed = completeTaskSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid completion payload.' }, { status: 400 })
    }

    const { data: existing } = await db
      .from('bike_maintenance_tasks')
      .select('id, interval_days')
      .eq('id', parsed.data.task_id)
      .eq('bike_id', bikeId)
      .eq('customer_id', customer.id)
      .maybeSingle()

    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Maintenance task not found.' }, { status: 404 })
    }

    const nextDue = existing.interval_days
      ? addDaysIsoDate(parsed.data.completed_at, existing.interval_days)
      : null

    const { data: updated, error } = await db
      .from('bike_maintenance_tasks')
      .update({
        last_completed_at: parsed.data.completed_at,
        next_due_at: nextDue,
        status: nextDue ? computeMaintenanceTaskStatus(nextDue, parsed.data.completed_at) : 'completed',
        completion_notes: parsed.data.completion_notes ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .eq('customer_id', customer.id)
      .select('*')
      .single()

    if (error || !updated) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Failed to complete maintenance task.' },
        { status: 500 }
      )
    }

    await recordRetentionEvent({
      customerId: customer.id,
      authUserId: customer.authUserId,
      email: customer.email,
      eventType: 'maintenance_task_completed',
      entityType: 'bike_maintenance_task',
      entityId: updated.id,
      metadata: { bikeId, completedAt: parsed.data.completed_at },
    })

    return NextResponse.json({ ok: true, task: updated })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update task.' }, { status: 500 })
  }
}
