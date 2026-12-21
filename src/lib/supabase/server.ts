import { createServerClient } from '@supabase/ssr'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

const PLACEHOLDER_URLS = ['your-project-ref.supabase.co', 'example.supabase.co']
const PLACEHOLDER_KEYS = ['your-supabase-anon-key', 'your-supabase-service-role-key']

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  if (!url || !anon) return false
  if (PLACEHOLDER_URLS.some((p) => url.includes(p))) return false
  if (PLACEHOLDER_KEYS.some((p) => anon.includes(p))) return false
  return url.startsWith('https://') || url.startsWith('http://')
}

export function isServiceRoleConfigured(): boolean {
  if (typeof window !== 'undefined') return false
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!serviceKey) return false
  if (PLACEHOLDER_KEYS.some((p) => serviceKey.includes(p))) return false
  return isSupabaseConfigured()
}

export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) return null

  const cookieStore = await cookies()
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  return createServerClient(url, anonKey, {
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
 * Server-only privileged client using SUPABASE_SERVICE_ROLE_KEY.
 * Never import or call this from client components.
 */
export function createSupabaseServiceClient(): SupabaseClient | null {
  if (typeof window !== 'undefined') {
    throw new Error('createSupabaseServiceClient must only be called on the server.')
  }
  if (!isServiceRoleConfigured()) return null

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}
