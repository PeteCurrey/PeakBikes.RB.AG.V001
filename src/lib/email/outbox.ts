import type { SupabaseClient } from '@supabase/supabase-js'
import { after } from 'next/server'
import type { EmailContent } from './templates'

export interface QueuedEmail {
  /** One key per real-world event. A key is only ever sent once. */
  key: string
  template: string
  to: string | null | undefined
  content: EmailContent
}

const MAX_ATTEMPTS = 6

export function getEmailConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  const from = process.env.EMAIL_FROM?.trim()
  const live = process.env.VERCEL_ENV === 'production'
  const testRecipient = process.env.EMAIL_TEST_RECIPIENT?.trim()
  // Outside the live site every email goes to one test inbox, never to a customer.
  if (!apiKey || !from || (!live && !testRecipient)) return null
  return { apiKey, from, redirectTo: live ? null : testRecipient! }
}

/**
 * Saves emails to the outbox, then sends after the response. Never throws: an email
 * problem must not undo an order or a booking. Returns false when they could not be saved.
 */
export async function queueEmails(db: SupabaseClient, emails: QueuedEmail[]): Promise<boolean> {
  const rows = emails
    // Walk-in till sales have no address
    .filter((e) => e.to && !e.to.endsWith('.invalid'))
    .map((e) => ({
      dedupe_key: e.key,
      template: e.template,
      to_email: e.to,
      reply_to: process.env.EMAIL_REPLY_TO?.trim() || process.env.STAFF_ALERT_EMAIL?.trim() || null,
      subject: e.content.subject,
      html: e.content.html,
      body_text: e.content.text,
    }))
  if (rows.length === 0) return true

  const { error } = await db
    .from('email_outbox')
    .upsert(rows, { onConflict: 'dedupe_key', ignoreDuplicates: true })
  if (error) {
    console.error('[email] could not queue', { templates: rows.map((r) => r.template), message: error.message })
    return false
  }
  after(() => deliverDueEmails(db))
  return true
}

/** Sends what is due. Safe to run at the same time in several places. */
export async function deliverDueEmails(db: SupabaseClient, limit = 20): Promise<{ sent: number; failed: number }> {
  const result = { sent: 0, failed: 0 }
  const config = getEmailConfig()
  if (!config) return result

  const { data, error } = await db.rpc('claim_due_emails', { p_limit: limit })
  if (error) {
    console.error('[email] could not claim', { message: error.message })
    return result
  }

  for (const email of (data as any[]) ?? []) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
          // Resend drops repeats of the same key, so a crash after sending cannot send twice
          'Idempotency-Key': email.id,
        },
        body: JSON.stringify({
          from: config.from,
          to: [config.redirectTo ?? email.to_email],
          reply_to: email.reply_to ?? undefined,
          subject: config.redirectTo ? `[TEST] ${email.subject}` : email.subject,
          html: email.html,
          text: email.body_text,
        }),
        signal: AbortSignal.timeout(10_000),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(`Resend ${res.status}: ${body?.name ?? body?.message ?? 'error'}`)
      // The contents are not needed once sent, so personal details are not kept
      await db
        .from('email_outbox')
        .update({
          status: 'sent', sent_at: new Date().toISOString(), provider_message_id: body.id ?? null,
          html: null, body_text: null, last_error: null,
        })
        .eq('id', email.id)
      result.sent += 1
    } catch (err: any) {
      const giveUp = email.attempts >= MAX_ATTEMPTS
      await db
        .from('email_outbox')
        .update({
          status: giveUp ? 'failed' : 'pending',
          next_attempt_at: new Date(Date.now() + 2 ** email.attempts * 60_000).toISOString(),
          last_error: String(err?.message ?? 'Send failed').slice(0, 300),
        })
        .eq('id', email.id)
      console.error('[email] send failed', { id: email.id, template: email.template, attempt: email.attempts })
      result.failed += 1
    }
  }
  return result
}
