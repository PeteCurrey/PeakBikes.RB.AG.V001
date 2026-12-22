import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getPublishedStorefrontProducts } from '@/lib/storefront/catalogue'
import { getChatbotSettings } from '@/lib/chatbot/settings'
import { processChatTurn, type AuthenticatedCustomerContext } from '@/lib/chatbot/engine'
import { createKeyedSessionHash } from '@/lib/chatbot/retention'
import { getCustomerSessionContext } from '@/lib/customer/auth'
import { createSupabaseServiceClient, isSupabaseConfigured } from '@/lib/supabase/server'

const RATE_WINDOW_MS = 60 * 1000
const ipBuckets = new Map<string, number[]>()

function isRateLimited(ip: string, maxRequests: number): boolean {
  const now = Date.now()
  const recent = (ipBuckets.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS)
  if (recent.length >= maxRequests) {
    ipBuckets.set(ip, recent)
    return true
  }
  recent.push(now)
  ipBuckets.set(ip, recent)
  return false
}

const ChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(1500),
      })
    )
    .max(20)
    .optional(),
  snapshot: z
    .object({
      consentGranted: z.boolean().optional(),
      pageContext: z
        .object({
          path: z.string(),
          pageType: z.string(),
          pageLabel: z.string(),
          currentProduct: z
            .object({
              id: z.union([z.string(), z.number()]),
              slug: z.string(),
              name: z.string(),
              brand: z.string(),
              category: z.string(),
              price: z.number(),
              rrp: z.number().nullable().optional(),
              image: z.string(),
              travel: z.string().optional(),
              wheelSize: z.string().optional(),
              frameMaterial: z.string().optional(),
              inStock: z.boolean().optional(),
            })
            .nullable()
            .optional(),
          currentCategory: z.string().nullable().optional(),
          currentBrand: z.string().nullable().optional(),
          infoTopic: z.string().nullable().optional(),
        })
        .optional(),
      timeOnPageSec: z.number().optional(),
      maxScrollPct: z.number().optional(),
      totalPagesVisited: z.number().optional(),
      viewedProducts: z
        .array(
          z.object({
            id: z.union([z.string(), z.number()]),
            slug: z.string(),
            name: z.string(),
            brand: z.string(),
            category: z.string(),
            price: z.number(),
            image: z.string(),
            travel: z.string().optional(),
            wheelSize: z.string().optional(),
            frameMaterial: z.string().optional(),
          })
        )
        .optional(),
      recentSearches: z.array(z.string()).max(10).optional(),
      cartCount: z.number().optional(),
      cartSubtotal: z.number().optional(),
      amountToFreeShipping: z.number().optional(),
      freeShippingUnlocked: z.boolean().optional(),
      signals: z.array(z.string()).optional(),
      activeSpecialist: z.enum(['trail_assistant', 'bike_builder', 'pit_crew']).optional(),
      buildContext: z
        .object({
          baseBikeSlug: z.string().nullable().optional(),
          componentSlugs: z.array(z.string()).max(15).optional(),
          budgetGbp: z.number().nullable().optional(),
          discipline: z.string().nullable().optional(),
        })
        .optional(),
    })
    .optional(),
})

export async function POST(req: Request) {
  const startedAt = Date.now()
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'

  const { settings } = await getChatbotSettings()
  if (!settings.enabled) {
    return NextResponse.json(
      { ok: false, error: 'The AI Shopping Assistant is currently disabled.' },
      { status: 503 }
    )
  }

  if (isRateLimited(ip, settings.rateLimitPerMinute || 30)) {
    if (isSupabaseConfigured()) {
      const db = createSupabaseServiceClient()
      if (db) {
        await db.from('ai_security_events').insert({
          event_type: 'rate_limit',
          severity: 'medium',
          detail: 'Rate limit exceeded on /api/chat.',
        })
      }
    }
    return NextResponse.json(
      { ok: false, error: 'Too many messages. Please wait a moment and try again.' },
      { status: 429 }
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 })
  }

  const parsed = ChatRequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Invalid chat request.', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const [{ products }, custSession] = await Promise.all([
    getPublishedStorefrontProducts(),
    getCustomerSessionContext().catch(() => null),
  ])

  let customerContext: AuthenticatedCustomerContext | null = null
  if (custSession?.status === 'authenticated' && custSession.customer) {
    customerContext = {
      id: custSession.customer.id,
      firstName: custSession.customer.firstName,
      recentOrdersCount: 0,
      registeredBikesCount: 0,
    }
  }

  // Enforce consent boundary: if consentGranted !== true, strip behavioural trail
  const rawSnapshot = parsed.data.snapshot
  const safeSnapshot = rawSnapshot
    ? {
        ...rawSnapshot,
        viewedProducts: rawSnapshot.consentGranted ? rawSnapshot.viewedProducts : [],
        recentSearches: rawSnapshot.consentGranted ? rawSnapshot.recentSearches : [],
        signals: rawSnapshot.consentGranted ? rawSnapshot.signals : [],
      }
    : undefined

  const result = await processChatTurn({
    message: parsed.data.message,
    products,
    settings,
    snapshot: safeSnapshot,
    customerContext,
  })

  const latencyMs = Date.now() - startedAt
  const sessionHash = createKeyedSessionHash(ip)

  // Log aggregate non-PII operational telemetry & security events
  if (isSupabaseConfigured()) {
    const db = createSupabaseServiceClient()
    if (db) {
      const writes: PromiseLike<unknown>[] = [
        db.from('ai_assistant_events').insert({
          session_hash: sessionHash,
          event_type: result.intent === 'external_research' ? 'external_research' : result.showHandoffForm ? 'human_escalation' : 'chat_turn',
          page_type: safeSnapshot?.pageContext?.pageType || 'other',
          intent: result.intent,
          used_external_research: result.researchStatus === 'ok',
          research_failed: result.researchStatus === 'error' || result.researchStatus === 'no_verified_results',
          escalated_to_human: result.showHandoffForm,
          latency_ms: latencyMs,
          token_count: result.tokenCount,
          estimated_cost_gbp: Number(((result.tokenCount / 1000) * 0.0004).toFixed(6)),
        }),
      ]
      if (result.securityEvent) {
        writes.push(
          db.from('ai_security_events').insert({
            event_type: result.securityEvent.eventType,
            severity: result.securityEvent.severity,
            detail: result.securityEvent.detail,
          })
        )
      }
      await Promise.allSettled(writes)
    }
  }

  return NextResponse.json({
    ok: true,
    reply: result.reply,
    products: result.products,
    citations: result.citations,
    researchStatus: result.researchStatus,
    quickReplies: result.quickReplies,
    showHandoffForm: result.showHandoffForm,
    intent: result.intent,
    specialistUsed: result.specialistUsed || 'trail_assistant',
    buildSummary: result.buildSummary || null,
  })
}
