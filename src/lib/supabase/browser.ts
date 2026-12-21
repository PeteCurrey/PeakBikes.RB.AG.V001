'use client'

import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

export interface BrowserSupabaseConfig {
  url: string
  anonKey: string
}

function resolveBrowserConfig(override?: BrowserSupabaseConfig | null): BrowserSupabaseConfig | null {
  const url = (override?.url || process.env.NEXT_PUBLIC_SUPABASE_URL)?.trim()
  const anonKey = (override?.anonKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)?.trim()
  if (!url || !anonKey) return null
  if (url.includes('your-project-ref.supabase.co') || url.includes('example.supabase.co')) return null
  if (anonKey.includes('your-supabase-anon-key')) return null
  if (!url.startsWith('https://') && !url.startsWith('http://')) return null
  return { url, anonKey }
}

export function isBrowserSupabaseConfigured(override?: BrowserSupabaseConfig | null): boolean {
  return resolveBrowserConfig(override) !== null
}

export function createSupabaseBrowserClient(override?: BrowserSupabaseConfig | null): SupabaseClient | null {
  const config = resolveBrowserConfig(override)
  if (!config) return null
  return createBrowserClient(config.url, config.anonKey)
}
