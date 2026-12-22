import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createKeyedSessionHash } from '@/lib/chatbot/retention'
import { createSupabaseServiceClient, isSupabaseConfigured } from '@/lib/supabase/server'

const FeedbackSchema = z.object({
  rating: z.union([z.literal(1), z.literal(-1)]),
  intent: z.string().max(80).optional(),
  pageType: z.string().max(40).optional(),
})

export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = FeedbackSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid feedback payload' }, { status: 400 })
  }

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  const sessionHash = createKeyedSessionHash(ip)

  if (isSupabaseConfigured()) {
    const db = createSupabaseServiceClient()
    if (db) {
      await db.from('ai_assistant_events').insert({
        session_hash: sessionHash,
        event_type: 'feedback',
        page_type: parsed.data.pageType || 'other',
        intent: parsed.data.intent || 'feedback',
        feedback_rating: parsed.data.rating,
      })
    }
  }

  return NextResponse.json({ ok: true })
}
