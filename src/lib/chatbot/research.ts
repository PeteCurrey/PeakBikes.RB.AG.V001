import crypto from 'crypto'
import { createSupabaseServiceClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { isApprovedResearchDomain, sanitizeUntrustedText } from './security'

export type SourceTier =
  | 'manufacturer'
  | 'component_maker'
  | 'cycling_publication'
  | 'specialist_retailer'
  | 'community_discussion'

export interface ExternalResearchCitation {
  title: string
  url: string
  domain: string
  sourceTier: SourceTier
  sourceLabel: string
  snippet: string
  publishedDate: string | null
  retrievedAt: string
}

export interface ExternalResearchResult {
  status: 'ok' | 'provider_not_configured' | 'no_verified_results' | 'disabled' | 'error'
  provider: string | null
  query: string
  citations: ExternalResearchCitation[]
  retrievedAt: string
  note?: string
}

const DEFAULT_APPROVED_DOMAINS = [
  'specialized.com',
  'trekbikes.com',
  'giant-bicycles.com',
  'santacruzbicycles.com',
  'bike.shimano.com',
  'sram.com',
  'ridefox.com',
  'rockshox.com',
  'bikeradar.com',
  'pinkbike.com',
  'mbr.co.uk',
  'cyclingweekly.com',
  'singletrackworld.com',
]

const MAX_RESEARCH_RESPONSE_BYTES = 256 * 1024 // 256 KB cap
const MEMORY_CACHE = new Map<string, { expiresAt: number; result: ExternalResearchResult }>()
const CACHE_TTL_MS = 60 * 60 * 1000 // 1 hour

export async function readResponseTextWithLimit(res: Response, maxBytes = MAX_RESEARCH_RESPONSE_BYTES): Promise<string> {
  if (!res.body) return await res.text()
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (value) {
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel()
        throw new Error('External response exceeded maximum allowed size.')
      }
      chunks.push(value)
    }
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8')
}

export function classifySourceTier(domain: string): { tier: SourceTier; label: string } {
  const d = domain.toLowerCase()
  if (
    ['specialized.com', 'trekbikes.com', 'giant-bicycles.com', 'santacruzbicycles.com'].some((m) =>
      d.includes(m)
    )
  ) {
    return { tier: 'manufacturer', label: 'Verified Manufacturer' }
  }
  if (['shimano.com', 'sram.com', 'ridefox.com', 'rockshox.com'].some((c) => d.includes(c))) {
    return { tier: 'component_maker', label: 'Component Manufacturer' }
  }
  if (['bikeradar.com', 'pinkbike.com', 'mbr.co.uk', 'cyclingweekly.com'].some((p) => d.includes(p))) {
    return { tier: 'cycling_publication', label: 'Independent Cycling Publication' }
  }
  if (['singletrackworld.com', 'reddit.com', 'mtbr.com'].some((f) => d.includes(f))) {
    return { tier: 'community_discussion', label: 'Community Discussion (User Opinion)' }
  }
  return { tier: 'specialist_retailer', label: 'Specialist Reference' }
}

function tierRank(tier: SourceTier): number {
  switch (tier) {
    case 'manufacturer':
      return 1
    case 'component_maker':
      return 2
    case 'cycling_publication':
      return 3
    case 'specialist_retailer':
      return 4
    case 'community_discussion':
      return 5
  }
}

export async function runControlledExternalResearch(params: {
  query: string
  enabled: boolean
  approvedDomains?: string[]
}): Promise<ExternalResearchResult> {
  const retrievedAt = new Date().toISOString()
  const cleanQuery = sanitizeUntrustedText(params.query).slice(0, 180)

  if (!params.enabled) {
    return {
      status: 'disabled',
      provider: null,
      query: cleanQuery,
      citations: [],
      retrievedAt,
      note: 'External research is currently disabled in Store Settings.',
    }
  }

  const allowedDomains =
    params.approvedDomains && params.approvedDomains.length > 0
      ? params.approvedDomains
      : DEFAULT_APPROVED_DOMAINS

  const queryHash = crypto
    .createHash('sha256')
    .update(`${cleanQuery.toLowerCase()}::${allowedDomains.join(',')}`)
    .digest('hex')

  // 1. Check in-memory cache
  const memHit = MEMORY_CACHE.get(queryHash)
  if (memHit && memHit.expiresAt > Date.now()) {
    return memHit.result
  }

  // 2. Check Supabase persistent cache if configured
  if (isSupabaseConfigured()) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data: cached } = await db
        .from('ai_research_cache')
        .select('provider, results_json, retrieved_at, expires_at')
        .eq('query_hash', queryHash)
        .maybeSingle()

      if (cached && new Date(cached.expires_at).getTime() > Date.now()) {
        const result: ExternalResearchResult = {
          status: Array.isArray(cached.results_json) && cached.results_json.length > 0 ? 'ok' : 'no_verified_results',
          provider: cached.provider,
          query: cleanQuery,
          citations: (cached.results_json as ExternalResearchCitation[]) || [],
          retrievedAt: cached.retrieved_at,
        }
        MEMORY_CACHE.set(queryHash, { expiresAt: Date.now() + CACHE_TTL_MS, result })
        return result
      }
    }
  }

  // 3. Controlled provider lookup (Tavily or Serper via server-side env vars; redirects disallowed)
  const tavilyKey = process.env.TAVILY_API_KEY
  const serperKey = process.env.SERPER_API_KEY

  if (!tavilyKey && !serperKey) {
    return {
      status: 'provider_not_configured',
      provider: null,
      query: cleanQuery,
      citations: [],
      retrievedAt,
      note: 'Live external search provider (TAVILY_API_KEY or SERPER_API_KEY) is not configured in this environment.',
    }
  }

  try {
    let rawItems: { title: string; url: string; content: string; publishedDate?: string | null }[] = []
    let providerUsed = ''

    if (tavilyKey) {
      providerUsed = 'tavily'
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 5000)
      try {
        const res = await fetch('https://api.tavily.com/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          redirect: 'error',
          signal: controller.signal,
          body: JSON.stringify({
            api_key: tavilyKey,
            query: cleanQuery,
            search_depth: 'basic',
            include_domains: allowedDomains,
            max_results: 5,
          }),
        })
        if (res.ok) {
          const text = await readResponseTextWithLimit(res)
          const data = JSON.parse(text)
          rawItems = Array.isArray(data?.results)
            ? data.results.map((r: any) => ({
                title: String(r.title || ''),
                url: String(r.url || ''),
                content: String(r.content || ''),
                publishedDate: r.published_date ? String(r.published_date) : null,
              }))
            : []
        }
      } finally {
        clearTimeout(timeout)
      }
    } else if (serperKey) {
      providerUsed = 'serper'
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 5000)
      try {
        const siteFilter = allowedDomains.slice(0, 6).map((d) => `site:${d}`).join(' OR ')
        const res = await fetch('https://google.serper.dev/search', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-KEY': serperKey,
          },
          redirect: 'error',
          signal: controller.signal,
          body: JSON.stringify({
            q: `${cleanQuery} (${siteFilter})`,
            num: 5,
          }),
        })
        if (res.ok) {
          const text = await readResponseTextWithLimit(res)
          const data = JSON.parse(text)
          rawItems = Array.isArray(data?.organic)
            ? data.organic.map((r: any) => ({
                title: String(r.title || ''),
                url: String(r.link || ''),
                content: String(r.snippet || ''),
                publishedDate: r.date ? String(r.date) : null,
              }))
            : []
        }
      } finally {
        clearTimeout(timeout)
      }
    }

    // 4. Strictly validate domain, sanitize untrusted content, and rank by source hierarchy
    const citations: ExternalResearchCitation[] = rawItems
      .filter((item) => isApprovedResearchDomain(item.url, allowedDomains))
      .map((item) => {
        const domain = new URL(item.url).hostname.replace(/^www\./, '')
        const { tier, label } = classifySourceTier(domain)
        return {
          title: sanitizeUntrustedText(item.title).slice(0, 120),
          url: item.url,
          domain,
          sourceTier: tier,
          sourceLabel: label,
          snippet: sanitizeUntrustedText(item.content).slice(0, 320),
          publishedDate: item.publishedDate || null,
          retrievedAt,
        }
      })
      .sort((a, b) => tierRank(a.sourceTier) - tierRank(b.sourceTier))
      .slice(0, 4)

    const result: ExternalResearchResult = {
      status: citations.length > 0 ? 'ok' : 'no_verified_results',
      provider: providerUsed,
      query: cleanQuery,
      citations,
      retrievedAt,
    }

    MEMORY_CACHE.set(queryHash, { expiresAt: Date.now() + CACHE_TTL_MS, result })

    if (isSupabaseConfigured()) {
      const db = createSupabaseServiceClient()
      if (db) {
        await db.from('ai_research_cache').upsert(
          {
            query_hash: queryHash,
            query_text: cleanQuery,
            provider: providerUsed,
            results_json: citations,
            retrieved_at: retrievedAt,
            expires_at: new Date(Date.now() + CACHE_TTL_MS).toISOString(),
          },
          { onConflict: 'query_hash' }
        )
      }
    }

    return result
  } catch (err) {
    return {
      status: 'error',
      provider: null,
      query: cleanQuery,
      citations: [],
      retrievedAt,
      note: err instanceof Error ? err.message : 'External research request failed.',
    }
  }
}
