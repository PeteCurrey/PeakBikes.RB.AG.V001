import type { SupabaseClient } from '@supabase/supabase-js'

interface CachedRedirect {
  source_path: string
  target_path: string
  status_code: number
}

let cachedRedirects: CachedRedirect[] | null = null
let cacheExpiresAt = 0
const CACHE_TTL_MS = 60_000

export function invalidateRedirectsCache(): void {
  cachedRedirects = null
  cacheExpiresAt = 0
}

export async function resolvePublicRedirect(
  supabase: SupabaseClient,
  pathname: string
): Promise<{ targetPath: string; statusCode: 301 | 302 } | null> {
  const now = Date.now()
  if (!cachedRedirects || now >= cacheExpiresAt) {
    const { data } = await supabase
      .from('url_redirects')
      .select('source_path, target_path, status_code')
      .eq('is_active', true)
      .limit(500)

    cachedRedirects = (data ?? []) as CachedRedirect[]
    cacheExpiresAt = now + CACHE_TTL_MS
  }

  const match = cachedRedirects.find((r) => r.source_path === pathname)
  if (!match || !match.target_path || match.target_path === pathname) {
    return null
  }

  return {
    targetPath: match.target_path,
    statusCode: match.status_code === 302 ? 302 : 301,
  }
}
