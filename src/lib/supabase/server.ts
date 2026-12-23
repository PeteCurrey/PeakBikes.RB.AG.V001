import { createServerClient } from '@supabase/ssr'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { refreshingFetch } from '@/lib/storefront/refresh'

const PLACEHOLDER_URLS = ['your-project-ref.supabase.co', 'example.supabase.co']
const PLACEHOLDER_KEYS = ['your-supabase-anon-key', 'your-supabase-service-role-key']

export interface SupabasePublicConfig {
  url: string
  anonKey: string
}

export function getSupabasePublicConfig(): SupabasePublicConfig | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)?.trim()
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY)?.trim()
  if (!url || !anonKey) return null
  if (PLACEHOLDER_URLS.some((p) => url.includes(p))) return null
  if (PLACEHOLDER_KEYS.some((p) => anonKey.includes(p))) return null
  if (!url.startsWith('https://') && !url.startsWith('http://')) return null
  return { url, anonKey }
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicConfig() !== null
}

export function isServiceRoleConfigured(): boolean {
  if (typeof window !== 'undefined') return false
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!serviceKey) return false
  if (PLACEHOLDER_KEYS.some((p) => serviceKey.includes(p))) return false
  return isSupabaseConfigured()
}

export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const config = getSupabasePublicConfig()
  if (!config) return null

  const cookieStore = await cookies()
  const { url, anonKey } = config

  return createServerClient(url, anonKey, {
    global: { fetch: refreshingFetch },
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // Called from a Server Component where setting cookies is a no-op;
          // proxy.ts handles session cookie refresh on navigation.
        }
      },
    },
  })
}

/**
 * For public pages: what any visitor may read, with no sign-in. It never looks at cookies,
 * so the pages that use it can be stored and shared.
 */
export function createSupabasePublicClient(): SupabaseClient | null {
  const config = getSupabasePublicConfig()
  if (!config) return null
  return createClient(config.url, config.anonKey, { auth: { autoRefreshToken: false, persistSession: false } })
}

/**
 * Server-only privileged client using SUPABASE_SERVICE_ROLE_KEY.
 * Never import or call this from client components.
 */
export function createSupabaseServiceClient(): SupabaseClient | null {
  if (typeof window !== 'undefined') {
    throw new Error('createSupabaseServiceClient must only be called on the server.')
  }
  const config = getSupabasePublicConfig()
  if (!config || !isServiceRoleConfigured()) return null

  return createClient(
    config.url,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: { fetch: refreshingFetch },
    }
  )
}
