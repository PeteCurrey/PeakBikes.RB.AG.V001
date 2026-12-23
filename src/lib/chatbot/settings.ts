import { promises as fs } from 'fs'
import path from 'path'
import { hasUnprovenClaim } from '@/config/claims'
import { createSupabaseServerClient, createSupabaseServiceClient, isSupabaseConfigured } from '@/lib/supabase/server'
import {
  ChatbotSettingsSchema,
  DEFAULT_CHATBOT_SETTINGS,
  DEFAULT_APPROVED_RESEARCH_DOMAINS,
  DEFAULT_SYSTEM_PROMPT,
  type ChatbotSettings,
} from './schema'

export {
  ChatbotSettingsSchema,
  DEFAULT_CHATBOT_SETTINGS,
  DEFAULT_APPROVED_RESEARCH_DOMAINS,
  DEFAULT_SYSTEM_PROMPT,
  type ChatbotSettings,
}

const LOCAL_FALLBACK_FILE = path.join(process.cwd(), '.chatbot-settings.json')

async function readLocalFallback(): Promise<ChatbotSettings | null> {
  try {
    const raw = await fs.readFile(LOCAL_FALLBACK_FILE, 'utf8')
    const parsed = ChatbotSettingsSchema.safeParse({
      ...DEFAULT_CHATBOT_SETTINGS,
      ...JSON.parse(raw),
    })
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

async function writeLocalFallback(settings: ChatbotSettings): Promise<void> {
  try {
    await fs.writeFile(LOCAL_FALLBACK_FILE, JSON.stringify(settings, null, 2), 'utf8')
  } catch {
    // Ignore read-only filesystem errors (e.g. serverless production)
  }
}

/** Older saved wording called the rule-based assistant "AI". Show the default instead. */
export function honestSettings(settings: ChatbotSettings): ChatbotSettings {
  const honest = (text: string, fallback: string) => (/\bAI\b/.test(text) || hasUnprovenClaim(text) ? fallback : text)
  return {
    ...settings,
    roleTitle: honest(settings.roleTitle, DEFAULT_CHATBOT_SETTINGS.roleTitle),
    welcomeMessage: honest(settings.welcomeMessage, DEFAULT_CHATBOT_SETTINGS.welcomeMessage),
  }
}

export async function getChatbotSettings(): Promise<{
  settings: ChatbotSettings
  source: 'supabase' | 'local_file' | 'default'
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient()
    if (supabase) {
      const { data, error } = await supabase
        .from('store_settings')
        .select('value')
        .eq('key', 'chatbot')
        .maybeSingle()

      if (!error && data?.value) {
        const parsed = ChatbotSettingsSchema.safeParse({
          ...DEFAULT_CHATBOT_SETTINGS,
          ...(typeof data.value === 'object' ? data.value : {}),
        })
        if (parsed.success) {
          return { settings: honestSettings(parsed.data), source: 'supabase' }
        }
      }
    }
  }

  const local = await readLocalFallback()
  if (local) {
    return { settings: local, source: 'local_file' }
  }

  return { settings: DEFAULT_CHATBOT_SETTINGS, source: 'default' }
}

export async function saveChatbotSettings(
  input: ChatbotSettings,
  actorId?: string | null
): Promise<{
  ok: boolean
  settings: ChatbotSettings
  persistedTo: 'supabase' | 'local_file'
  error?: string
}> {
  const validated = ChatbotSettingsSchema.parse(input)

  if (isSupabaseConfigured()) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { error } = await db.from('store_settings').upsert(
        {
          key: 'chatbot',
          value: validated,
          updated_by: actorId ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      )

      if (!error) {
        await writeLocalFallback(validated)
        return { ok: true, settings: validated, persistedTo: 'supabase' }
      }
    }
  }

  await writeLocalFallback(validated)
  return { ok: true, settings: validated, persistedTo: 'local_file' }
}
