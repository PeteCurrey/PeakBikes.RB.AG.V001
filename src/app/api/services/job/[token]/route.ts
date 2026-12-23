import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getClientIp, isRateLimited } from '@/lib/rate-limit'
import { answerEstimate, cancelJob, customerJob, findJob, JobError, moveJob, payJobBalance, sendMessage, slotsToMove } from '@/lib/services/jobs'
import { PREFERRED_WINDOWS } from '@/lib/services/shared'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

type Context = { params: Promise<{ token: string }> }

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('answer'), approved: z.array(z.string().uuid()).max(50), declined: z.array(z.string().uuid()).max(50),
    name: z.string().trim().min(2, 'Enter your name.').max(120),
  }),
  z.object({ action: z.literal('message'), body: z.string().trim().min(1, 'Write a message first.').max(2000) }),
  z.object({ action: z.literal('cancel') }),
  z.object({ action: z.literal('move'), startsAt: z.string().datetime({ offset: true }) }),
  z.object({ action: z.literal('ask_date'), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date.'), window: z.enum(PREFERRED_WINDOWS) }),
  z.object({ action: z.literal('pay') }),
])

const missing = () => NextResponse.json({ ok: false, error: 'We could not find that booking.' }, { status: 404 })

export async function GET(req: Request, { params }: Context) {
  const db = createSupabaseServiceClient()
  if (!db) return NextResponse.json({ ok: false, error: 'Bookings are not available at the moment.' }, { status: 503 })
  const job = await findJob(db, { token: (await params).token })
  if (!job) return missing()
  if (new URL(req.url).searchParams.has('slots')) return NextResponse.json({ ok: true, slots: await slotsToMove(db, job) })
  return NextResponse.json({ ok: true, job: await customerJob(db, job) })
}

export async function POST(req: Request, { params }: Context) {
  const db = createSupabaseServiceClient()
  if (!db) return NextResponse.json({ ok: false, error: 'Bookings are not available at the moment.' }, { status: 503 })
  if (await isRateLimited(db, 'job', getClientIp(req), 40, 600)) {
    return NextResponse.json({ ok: false, error: 'Too many attempts. Please wait a few minutes.' }, { status: 429 })
  }
  const token = (await params).token
  const parsed = actionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? 'Check your details.' }, { status: 400 })
  const input = parsed.data

  try {
    const job = await findJob(db, { token })
    if (!job) return missing()
    let clientSecret: string | undefined
    if (input.action === 'answer') await answerEstimate(db, job, input.approved, input.declined, input.name)
    if (input.action === 'message') await sendMessage(db, job, input.body, 'customer')
    if (input.action === 'cancel') await cancelJob(db, job, 'customer', 'Cancelled by the customer')
    if (input.action === 'move') await moveJob(db, job, { startsAt: input.startsAt }, 'customer')
    if (input.action === 'ask_date') await moveJob(db, job, { date: input.date, window: input.window }, 'customer')
    if (input.action === 'pay') clientSecret = await payJobBalance(db, job)
    return NextResponse.json({ ok: true, clientSecret, job: await customerJob(db, await findJob(db, { token })) })
  } catch (error: any) {
    if (error instanceof JobError) return NextResponse.json({ ok: false, error: error.message }, { status: error.status })
    console.error('[services/job]', { action: input.action, message: error?.message })
    return NextResponse.json({ ok: false, error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
