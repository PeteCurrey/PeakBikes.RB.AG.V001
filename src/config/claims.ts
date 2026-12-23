/**
 * Claims that need written evidence from Pete before they can appear on the site.
 *
 * Text saved in the database (brands, service plans, chat settings) can still hold
 * old wording, so it passes through here before a customer sees it. A unit test
 * applies the same list to the source code.
 */
export const UNPROVEN_CLAIMS = [
  /cytech/i,
  /42[\s-]?point/i,
  /\b0%\s*(?:apr|finance|interest)/i,
  /\b(?:12|24|36)[\s-]month finance/i,
  /interest[\s-]free/i,
  /cycle[\s-]to[\s-]work/i,
  /novuna|klarna|paypal/i,
  /price match/i,
  /(?:five|5)[\s-]year (?:frame )?warranty/i,
  /\bdpd\b/i,
  /next[\s-]day/i,
  /0800/,
  /peakbikes\.com/i,
  /new season/i,
  /S40\s*(?:–|-|to)\s*S45/i,
  /certified mechanics?|qualified (?:Peak Bikes )?mechanics?/i,
  /\bPDI\b|pre-delivery inspection/i,
  /showroom/i,
]

/** Work that stays hidden until Pete confirms the tools, training and access. */
const UNCONFIRMED_WORK =
  /damper|(?:full|rear) (?:fork|shock) service|fork rebuild|shock rebuild|200[\s-]hour|firmware|\bEP801\b|motor (?:diagnos|removal|electrical)|(?:battery|electrical|motor|e-bike|ebike)[\s-](?:health|fault|wiring|diagnos)|bike[\s-]fit/i

export function hasUnprovenClaim(text: string | null | undefined): boolean {
  return Boolean(text) && UNPROVEN_CLAIMS.some((claim) => claim.test(text as string))
}

export function isUnconfirmedWork(text: string | null | undefined): boolean {
  return Boolean(text) && UNCONFIRMED_WORK.test(text as string)
}

/** Returns the text only if it is safe to show; otherwise the alternative. */
export function provenText(text: string | null | undefined, alternative = ''): string {
  const value = text ?? ''
  return !value || hasUnprovenClaim(value) || isUnconfirmedWork(value) ? alternative : value
}

export function provenItems(items: string[]): string[] {
  return items.filter((item) => provenText(item) !== '')
}

/** A service name must never be blank, so only the unproven part is removed. */
export function provenServiceName(name: string): string {
  return name.replace(/\s*\(PDI\)/i, '')
}
