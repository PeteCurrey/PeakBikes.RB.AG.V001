import type { SupabaseClient } from '@supabase/supabase-js'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { londonDate, type Quote, type ServiceChannel } from './shared'

export interface WorkshopSettings {
  assessmentMinutes: number
  serviceReminderMonths: number
  horizonDays: number
}

export async function getWorkshopSettings(db: SupabaseClient): Promise<WorkshopSettings> {
  const { data, error } = await db.from('workshop_settings').select('*').eq('id', true).single()
  if (error) throw new Error(`workshop_settings: ${error.message}`)
  return {
    assessmentMinutes: data.assessment_minutes,
    serviceReminderMonths: data.service_reminder_months,
    horizonDays: data.horizon_days,
  }
}

/** The hours set in admin, Monday first. Empty until they are set, so pages leave them out. */
export async function getOpeningHours(): Promise<{ weekday: number; opens: string; closes: string }[]> {
  const db = createSupabaseServiceClient()
  if (!db) return []
  const { data } = await db.from('workshop_opening_hours').select('weekday, opens, closes')
  return (data ?? [])
    .map((row: any) => ({ weekday: Number(row.weekday), opens: String(row.opens).slice(0, 5), closes: String(row.closes).slice(0, 5) }))
    .sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7))
}

/** Every free start time for work of this length. Empty when no hours or shifts are set. */
export async function getFreeSlots(
  db: SupabaseClient,
  options: { channel: ServiceChannel; quote: Pick<Quote, 'minutes' | 'lines'>; from?: string; days?: number; areaId?: string | null }
): Promise<string[]> {
  const { data, error } = await db.rpc('workshop_slots', {
    p_channel: options.channel,
    p_minutes: options.quote.minutes,
    p_from: options.from ?? londonDate(),
    p_days: options.days ?? 42,
    p_free_check: options.quote.lines.some((line) => line.priceType === 'free'),
    p_area_id: options.areaId ?? null,
  })
  if (error) throw new Error(`workshop_slots: ${error.message}`)
  return (data ?? []).map((row: string | { starts_at: string }) => new Date(typeof row === 'string' ? row : row.starts_at).toISOString())
}

/** The first free time for a job of this length, for "next slot" labels. Null when unknown. */
export async function getNextSlot(minutes: number, channel: ServiceChannel = 'workshop'): Promise<string | null> {
  const db = createSupabaseServiceClient()
  if (!db) return null
  try {
    return (await getFreeSlots(db, { channel, quote: { minutes, lines: [] } }))[0] ?? null
  } catch (error: any) {
    console.error('[services] next slot failed', { message: error?.message })
    return null
  }
}

export async function getEbikeSystems(db: SupabaseClient): Promise<string[]> {
  const { data } = await db.from('workshop_ebike_systems').select('name').order('name')
  return (data ?? []).map((row: { name: string }) => row.name)
}
