import crypto from 'node:crypto'

/** Stored with each sign-up as the record of what the person agreed to. */
export const NEWSLETTER_CONSENT =
  'Email me Peak Bikes news about bikes, parts and workshop offers. I can unsubscribe at any time.'

export const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex')
export const newToken = () => crypto.randomBytes(32).toString('base64url')

const sign = (id: string, secret: string) => crypto.createHmac('sha256', secret).update(`unsubscribe:${id}`).digest('base64url')

/** An unsubscribe code for one subscriber that needs nothing extra stored. */
export const unsubscribeCode = (id: string, secret: string) => `u.${id}.${sign(id, secret)}`

/** The subscriber the code is for, or null if it has been altered. */
export function readUnsubscribeCode(code: string, secret: string): string | null {
  const [kind, id, signature] = code.split('.')
  if (kind !== 'u' || !id || !signature) return null
  const expected = sign(id, secret)
  return signature.length === expected.length && crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected)) ? id : null
}
