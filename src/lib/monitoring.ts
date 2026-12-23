import crypto from 'node:crypto'
import { deliverDueEmails } from '@/lib/email/outbox'
import { SITE_URL } from '@/config/site'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export interface SiteError {
  message: string
  /** The kind of page, such as /products/[slug]. Never an address, which can hold a customer's private link. */
  route: string
  where: 'server' | 'browser'
  digest?: string
}

/** Removes anything that could identify a customer: addresses, long codes and numbers. */
export const withoutPersonalDetails = (text: string) =>
  text.replace(/[^\s@]+@[^\s@]+/g, '[email]').replace(/https?:\/\/\S+/g, '[link]').replace(/[\w-]{24,}/g, '[code]').replace(/\d{6,}/g, '[number]').slice(0, 300)

/** Logs a fault, and emails ERROR_ALERT_EMAIL once an hour for each different one. Never throws. */
export async function reportError(error: SiteError): Promise<void> {
  const message = withoutPersonalDetails(error.message)
  console.error('[site-error]', { ...error, message })
  const to = process.env.ERROR_ALERT_EMAIL?.trim()
  if (!to) return
  try {
    const db = createSupabaseServiceClient()
    if (!db) return
    const hour = new Date().toISOString().slice(0, 13)
    // A flood of different faults must not become a flood of emails
    const { count } = await db.from('email_outbox').select('id', { count: 'exact', head: true }).like('dedupe_key', `site_error:${hour}:%`)
    if ((count ?? 0) >= 10) return
    const fault = crypto.createHash('sha256').update(`${error.where}|${error.route}|${message}`).digest('hex').slice(0, 16)
    const lines = [`Where: ${error.route} (${error.where})`, `What: ${message}`, ...(error.digest ? [`Log reference: ${error.digest}`] : []), `Site: ${SITE_URL}`, 'You get one email an hour for each fault. The full details are in the Vercel logs.']
    const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    await db.from('email_outbox').upsert(
      { dedupe_key: `site_error:${hour}:${fault}`, template: 'site_error', to_email: to, subject: `Site fault: ${error.route}`, html: lines.map((line) => `<p>${escape(line)}</p>`).join(''), body_text: lines.join('\n') },
      { onConflict: 'dedupe_key', ignoreDuplicates: true },
    )
    await deliverDueEmails(db)
  } catch (failure: any) {
    console.error('[site-error] alert failed', { message: failure?.message })
  }
}
