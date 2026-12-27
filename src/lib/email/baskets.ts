import type { SupabaseClient } from '@supabase/supabase-js'
import { SITE_URL } from '../../config/site'
import { unsubscribeCode } from '../newsletter'
import { queueEmails } from './outbox'
import { basketReminder } from './templates'

/**
 * One reminder for a checkout that was never paid. Only for people who have confirmed they want
 * our emails, at most once a week, and not if they have since bought something.
 */
export async function queueBasketReminders(db: SupabaseClient, now = new Date()): Promise<number> {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret) return 0
  const ago = (hours: number) => new Date(now.getTime() - hours * 3600_000).toISOString()
  const { data: left, error } = await db.from('orders')
    .select('id, customer_email, created_at')
    .eq('status', 'cancelled').neq('payment_status', 'paid')
    .gte('created_at', ago(48)).lte('created_at', ago(1))
    .limit(200)
  if (error) {
    console.error('[email] basket reminders failed', { message: error.message })
    return 0
  }
  const byEmail = new Map((left ?? []).map((o) => [String(o.customer_email).toLowerCase(), o]))
  if (!byEmail.size) return 0
  const emails = [...byEmail.keys()]
  const [subscribers, bought] = await Promise.all([
    db.from('newsletter_subscribers').select('id, email').eq('status', 'confirmed').in('email', emails),
    db.from('orders').select('customer_email').in('customer_email', emails).in('payment_status', ['paid', 'partially_refunded']).gte('created_at', ago(48)),
  ])
  if (subscribers.error || bought.error) return 0
  const paid = new Set((bought.data ?? []).map((o) => String(o.customer_email).toLowerCase()))
  const week = Math.floor(now.getTime() / (7 * 86_400_000))
  const messages = (subscribers.data ?? [])
    .filter((s) => !paid.has(s.email))
    .map((s) => ({
      key: `basket:${s.id}:${week}`,
      template: 'basket_reminder',
      to: s.email,
      content: basketReminder(`${SITE_URL}/checkout`, `${SITE_URL}/newsletter?token=${unsubscribeCode(s.id, secret)}`),
    }))
  if (!messages.length || !(await queueEmails(db, messages))) return 0
  return messages.length
}
