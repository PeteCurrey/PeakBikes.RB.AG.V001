import { SITE_URL } from '@/config/site'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { getClientIp, isRateLimited } from '@/lib/rate-limit'
import { getEmailConfig, queueEmails } from '@/lib/email/outbox'
import { newsletterConfirm } from '@/lib/email/templates'
import { readUnsubscribeCode, hashToken, NEWSLETTER_CONSENT, newToken } from '@/lib/newsletter'

const signUpSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  consent: z.literal(true),
})
const tokenSchema = z.object({
  token: z.string().min(20).max(100),
  action: z.enum(['confirm', 'unsubscribe']),
})

/** Step one: record the request and email a confirmation link. */
export async function POST(req: Request) {
  const parsed = signUpSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Enter a valid email address and tick the box.' }, { status: 400 })
  }
  const db = createSupabaseServiceClient()
  // Without email there is no way to confirm, so do not collect the address
  if (!db || !getEmailConfig()) {
    return NextResponse.json({ ok: false, error: 'Sign-up is not available at the moment.' }, { status: 503 })
  }
  const { email } = parsed.data
  if (
    (await isRateLimited(db, 'newsletter', getClientIp(req), 5, 3600)) ||
    (await isRateLimited(db, 'newsletter-address', email, 3, 86_400))
  ) {
    return NextResponse.json({ ok: false, error: 'Too many attempts. Please try again later.' }, { status: 429 })
  }

  const { data: existing } = await db
    .from('newsletter_subscribers')
    .select('status')
    .eq('email', email)
    .maybeSingle()

  // The reply is the same either way, so the form cannot be used to find out who is on the list
  if (existing?.status !== 'confirmed') {
    const token = newToken()
    const { error } = await db.from('newsletter_subscribers').upsert(
      {
        email,
        status: 'pending',
        token_hash: hashToken(token),
        consent_text: NEWSLETTER_CONSENT,
        requested_at: new Date().toISOString(),
        unsubscribed_at: null,
      },
      { onConflict: 'email' }
    )
    if (error) {
      console.error('[newsletter] sign-up failed', { message: error.message })
      return NextResponse.json({ ok: false, error: 'We could not save that. Please try again.' }, { status: 500 })
    }
    const siteUrl = SITE_URL
    await queueEmails(db, [
      {
        key: `newsletter:${hashToken(token)}`,
        template: 'newsletter_confirm',
        to: email,
        content: newsletterConfirm(`${siteUrl}/newsletter?token=${token}`),
      },
    ])
  }
  return NextResponse.json({ ok: true })
}

/** Step two: the person presses the button. A link alone does nothing, because mail scanners open links. */
export async function PATCH(req: Request) {
  const parsed = tokenSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'This link is not valid.' }, { status: 400 })
  const db = createSupabaseServiceClient()
  if (!db) return NextResponse.json({ ok: false, error: 'Please try again later.' }, { status: 503 })

  const now = new Date().toISOString()
  const confirming = parsed.data.action === 'confirm'

  // Links in reminder emails carry a signed code instead of the sign-up token. They can only unsubscribe.
  const secret = process.env.CRON_SECRET?.trim()
  const subscriberId = secret && !confirming ? readUnsubscribeCode(parsed.data.token, secret) : null
  if (subscriberId) {
    const { error } = await db.from('newsletter_subscribers').update({ status: 'unsubscribed', unsubscribed_at: now }).eq('id', subscriberId)
    if (error) return NextResponse.json({ ok: false, error: 'Please try again later.' }, { status: 503 })
    return NextResponse.json({ ok: true })
  }
  const { data, error } = await db
    .from('newsletter_subscribers')
    .update(confirming ? { status: 'confirmed', confirmed_at: now } : { status: 'unsubscribed', unsubscribed_at: now })
    .eq('token_hash', hashToken(parsed.data.token))
    .in('status', confirming ? ['pending', 'confirmed'] : ['pending', 'confirmed', 'unsubscribed'])
    .select('id')
    .maybeSingle()
  if (error || !data) {
    return NextResponse.json({ ok: false, error: 'This link is not valid or has been replaced by a newer one.' }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
