import { NextResponse } from 'next/server'
import { z } from 'zod'
import { standardDelivery } from '@/lib/checkout/delivery'
import { getDeliveryRules } from '@/lib/checkout/rules'
import { getChatCatalogue } from '@/lib/storefront/catalogue'
import { getChatbotSettings } from '@/lib/chatbot/settings'
import { processChatTurn, toProductCard, type AuthenticatedCustomerContext, type ChatEngineResult } from '@/lib/chatbot/engine'
import { classifySourceTier } from '@/lib/chatbot/research'
import { claudeReply, isClaudeConfigured } from '@/lib/chatbot/claude'
import { serverShopData } from '@/lib/chatbot/shop-data-server'
import { workshopAnswer, type ChatLink } from '@/lib/chatbot/workshop'
import { createKeyedSessionHash } from '@/lib/chatbot/retention'
import { getCustomerSessionContext } from '@/lib/customer/auth'
import { getClientIp, isRateLimited } from '@/lib/rate-limit'
import { createSupabaseServiceClient, isSupabaseConfigured } from '@/lib/supabase/server'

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

/** Claude answers across the whole site per day. After that the set rules answer, so cost has a ceiling. */
const AI_REPLIES_PER_DAY = 500

type Turn = ChatEngineResult & { links: ChatLink[]; costUsd: number }

export async function POST(req: Request) {
  const startedAt = Date.now()
  const ip = getClientIp(req)

  const { settings } = await getChatbotSettings()
  if (!settings.enabled) {
    return NextResponse.json(
      { ok: false, error: 'The shopping assistant is switched off at the moment.' },
      { status: 503 }
    )
  }

  const limiterDb = createSupabaseServiceClient()
  if (limiterDb && (await isRateLimited(limiterDb, 'chat', ip, settings.rateLimitPerMinute || 30, 60))) {
    await limiterDb.from('ai_security_events').insert({
      event_type: 'rate_limit',
      severity: 'medium',
      detail: 'Rate limit exceeded on /api/chat.',
    })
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

  const rules = await getDeliveryRules()
  const delivery = rules && standardDelivery(rules)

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

  const fromRules = async (): Promise<Turn> => {
    const [products, custSession] = await Promise.all([
      getChatCatalogue(),
      getCustomerSessionContext().catch(() => null),
    ])
    const customerContext: AuthenticatedCustomerContext | null =
      custSession?.status === 'authenticated' && custSession.customer
        ? { id: custSession.customer.id, firstName: custSession.customer.firstName, recentOrdersCount: 0, registeredBikesCount: 0 }
        : null
    const result = await processChatTurn({ message: parsed.data.message, products, delivery, settings, snapshot: safeSnapshot, customerContext })
    // Refusals and safety answers stand. Otherwise a workshop question gets a workshop answer.
    const workshop = result.securityEvent
      ? null
      : await workshopAnswer(parsed.data.message, serverShopData, result.intent === 'uncertain_fallback')
    return workshop
      ? { ...result, ...workshop, products: [], citations: [], researchStatus: 'not_needed', costUsd: 0 }
      : { ...result, links: [], costUsd: 0 }
  }

  const useAi =
    settings.aiProvider !== 'deterministic' &&
    isClaudeConfigured() &&
    Boolean(limiterDb) &&
    !(await isRateLimited(limiterDb!, 'chat-ai-day', 'all', AI_REPLIES_PER_DAY, 86_400))

  const answer = async (onText?: (text: string) => void) => {
    let result: Turn
    try {
      if (!useAi) throw null
      const specialist = safeSnapshot?.activeSpecialist ?? 'trail_assistant'
      const page = safeSnapshot?.pageContext
      const reply = await claudeReply({
        messages: [...(parsed.data.history ?? []).slice(-10), { role: 'user', content: parsed.data.message }],
        specialist,
        page: page && { label: page.pageLabel.slice(0, 120), path: page.path.slice(0, 200), productSlug: page.currentProduct?.slug.slice(0, 120) },
        build: specialist === 'bike_builder' && safeSnapshot?.buildContext ? {
          bikeSlug: safeSnapshot.buildContext.baseBikeSlug?.slice(0, 120),
          partSlugs: (safeSnapshot.buildContext.componentSlugs ?? []).map((s) => s.slice(0, 120)),
          budgetGbp: safeSnapshot.buildContext.budgetGbp ?? undefined,
        } : undefined,
        delivery,
        settings,
        data: serverShopData,
        onText,
      })
      result = {
        reply: reply.reply, products: reply.products.map(toProductCard), links: reply.links, showHandoffForm: reply.showHandoffForm,
        intent: reply.intent, tokenCount: reply.tokenCount, costUsd: reply.estimatedCostUsd,
        citations: reply.citations.map((c) => {
          const domain = new URL(c.url).hostname.replace(/^www\./, '')
          const { tier, label } = classifySourceTier(domain)
          return { ...c, domain, sourceTier: tier, sourceLabel: label, publishedDate: null, retrievedAt: new Date().toISOString() }
        }),
        researchStatus: reply.citations.length ? 'ok' : 'not_needed', quickReplies: [], securityEvent: null, aiProviderUsed: 'anthropic', specialistUsed: specialist,
      }
    } catch (error: any) {
      if (error) console.error('[sam] Claude failed, answering with set rules', { message: error?.message })
      result = await fromRules()
    }
    await record(result)
    return {
      ok: true,
      reply: result.reply,
      products: result.products,
      links: result.links,
      citations: result.citations,
      researchStatus: result.researchStatus,
      quickReplies: result.quickReplies,
      showHandoffForm: result.showHandoffForm,
      intent: result.intent,
      specialistUsed: result.specialistUsed || 'trail_assistant',
      buildSummary: result.buildSummary || null,
    }
  }

  // Log aggregate non-PII operational telemetry & security events
  async function record(result: Turn) {
    if (!isSupabaseConfigured()) return
    const db = createSupabaseServiceClient()
    if (!db) return
    const writes: PromiseLike<unknown>[] = [
      db.from('ai_assistant_events').insert({
        session_hash: createKeyedSessionHash(ip),
        event_type: result.intent === 'external_research' ? 'external_research' : result.showHandoffForm ? 'human_escalation' : 'chat_turn',
        page_type: safeSnapshot?.pageContext?.pageType || 'other',
        intent: result.intent,
        used_external_research: result.researchStatus === 'ok',
        research_failed: result.researchStatus === 'error' || result.researchStatus === 'no_verified_results',
        escalated_to_human: result.showHandoffForm,
        latency_ms: Date.now() - startedAt,
        token_count: result.tokenCount,
        // The column is in pounds. Dollars are converted at a fixed, rounded-up 0.8.
        estimated_cost_gbp: Number((result.costUsd * 0.8).toFixed(6)),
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

  if (!req.headers.get('accept')?.includes('application/x-ndjson')) return NextResponse.json(await answer())

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: unknown) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
        } catch {
          // The visitor closed the page. Finish so the reply is still counted.
        }
      }
      try {
        send({ type: 'done', ...(await answer((text) => send({ type: 'text', text }))) })
      } catch (error: any) {
        console.error('[sam] reply failed', { message: error?.message })
        send({ type: 'done', ok: false, error: 'Sorry, something went wrong. Please try again.', showHandoffForm: true })
      }
      try {
        controller.close()
      } catch {
        // Already closed
      }
    },
  })
  return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' } })
}
