import crypto from 'node:crypto'

/** Stored with each sign-up as the record of what the person agreed to. */
export const NEWSLETTER_CONSENT =
  'Email me Peak Bikes news about bikes, parts and workshop offers. I can unsubscribe at any time.'

export const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex')
export const newToken = () => crypto.randomBytes(32).toString('base64url')
