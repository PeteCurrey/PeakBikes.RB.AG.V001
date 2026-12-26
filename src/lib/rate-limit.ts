import crypto from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'

export function getClientIp(req: Request): string {
  return (
    // Set by Cloudflare itself. Visitors can put anything in the first x-forwarded-for entry.
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  )
}

/**
 * Rate limit shared by every server instance, held in Postgres.
 * Only a keyed hash of the identifier is stored. If the limiter itself fails the
 * request is allowed and logged, so a fault here cannot stop customers buying.
 */
export async function isRateLimited(
  db: SupabaseClient,
  scope: string,
  identifier: string,
  max: number,
  windowSeconds: number
): Promise<boolean> {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || 'unconfigured'
  const hash = crypto.createHmac('sha256', secret).update(identifier.toLowerCase()).digest('hex')
  const { data, error } = await db.rpc('check_rate_limit', {
    p_key: `${scope}:${hash.slice(0, 40)}`,
    p_max: max,
    p_window_seconds: windowSeconds,
  })
  if (error) {
    console.error('[rate-limit] check failed', { scope, message: error.message })
    return false
  }
  return data === false
}
