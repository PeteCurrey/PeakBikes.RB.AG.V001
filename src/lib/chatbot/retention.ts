import crypto from 'crypto'
import { createSupabaseServiceClient, isSupabaseConfigured } from '@/lib/supabase/server'

/**
 * Generates a daily keyed HMAC-SHA256 session hash so IPv4 addresses cannot be
 * reversed via rainbow tables if telemetry rows are exported.
 */
export function createKeyedSessionHash(ip: string): string {
  const secret =
    process.env.CRON_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'peak-bikes-ephemeral-session-salt'
  const day = new Date().toISOString().slice(0, 10)
  return crypto
    .createHmac('sha256', secret)
    .update(`${ip}:${day}`)
    .digest('hex')
    .slice(0, 16)
}

/**
 * Enforces configured retentionDays across AI telemetry, security logs, and expired research cache.
 */
export async function enforceAiDataRetention(retentionDays: number): Promise<{
  ok: boolean
  deletedEvents: number
  deletedSecurityEvents: number
  deletedCacheEntries: number
}> {
  if (!isSupabaseConfigured()) {
    return { ok: false, deletedEvents: 0, deletedSecurityEvents: 0, deletedCacheEntries: 0 }
  }
  const db = createSupabaseServiceClient()
  if (!db) {
    return { ok: false, deletedEvents: 0, deletedSecurityEvents: 0, deletedCacheEntries: 0 }
  }

  const days = Math.max(1, Math.min(365, Math.floor(retentionDays)))
  const cutoffIso = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
  const nowIso = new Date().toISOString()

  const [evRes, secRes, cacheRes] = await Promise.all([
    db.from('ai_assistant_events').delete({ count: 'exact' }).lt('created_at', cutoffIso),
    db.from('ai_security_events').delete({ count: 'exact' }).lt('created_at', cutoffIso),
    db.from('ai_research_cache').delete({ count: 'exact' }).lt('expires_at', nowIso),
  ])

  return {
    ok: !evRes.error && !secRes.error && !cacheRes.error,
    deletedEvents: evRes.count ?? 0,
    deletedSecurityEvents: secRes.count ?? 0,
    deletedCacheEntries: cacheRes.count ?? 0,
  }
}
