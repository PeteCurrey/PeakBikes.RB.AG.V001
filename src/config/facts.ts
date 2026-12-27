/**
 * The only place the site keeps facts about the business.
 *
 * Nothing goes in here without evidence from Pete. When a fact is null, empty or
 * false, the site leaves the matching element out: it never shows a placeholder.
 */

export const TRADING_NAME = 'Peak Bikes'

/** One confirmed phone number for the whole site. */
export const CONTACT_PHONE: string | null = null

/** One confirmed email address, on a domain that accepts mail. */
export const CONTACT_EMAIL: string | null = null

export const WORKSHOP_ADDRESS = {
  street: 'Unit 2 Old Brick Works Lane',
  city: 'Chesterfield',
  postcode: 'S41 7JD',
  country: 'United Kingdom',
} as const

export const WORKSHOP_ADDRESS_LINE = [
  WORKSHOP_ADDRESS.street,
  WORKSHOP_ADDRESS.city,
  WORKSHOP_ADDRESS.postcode,
].join(', ')

/** Legal details. The site shows each one only once it is filled in. */
export const LEGAL_ENTITY_NAME: string | null = null
export const COMPANY_NUMBER: string | null = null
export const REGISTERED_OFFICE: string | null = null
export const VAT_NUMBER: string | null = null

/** Real profile addresses only. An empty list hides the icons. */
export const SOCIAL_LINKS: { network: 'Instagram' | 'Facebook' | 'YouTube' | 'X'; url: string }[] = []

/**
 * Mobile bookings stay off until Pete confirms the van is running, then sets
 * MOBILE_SERVICE_LIVE=true. Server only: pass the answer to client components.
 */
export function isMobileServiceLive(): boolean {
  return process.env.MOBILE_SERVICE_LIVE === 'true'
}

/**
 * Online workshop bookings stay closed until Pete opens them with WORKSHOP_BOOKING_OPEN=true.
 * Server only: pass the answer to client components.
 */
export function isWorkshopBookingOpen(): boolean {
  return process.env.WORKSHOP_BOOKING_OPEN === 'true'
}

/** S44 is not covered, so this list is never shortened to a range. */
export const MOBILE_POSTCODES = ['S40', 'S41', 'S42', 'S43', 'S45', 'DE4', 'DE45'] as const

/**
 * Manufacturer brands with a supplier confirmed as trading. Add a brand here once
 * Pete confirms an open account that allows online sale.
 */
const PUBLIC_MANUFACTURER_BRANDS: Record<string, string> = {
  shimano: 'Shimano',
  'dt-swiss': 'DT Swiss',
  renthal: 'Renthal',
}

/** Our own names: these need no supplier account. */
const OWN_BRANDS: Record<string, string> = {
  'peak-bikes': 'Peak Bikes',
  alkota: 'ALKOTA',
}

const PUBLIC_BRANDS: Record<string, string> = { ...PUBLIC_MANUFACTURER_BRANDS, ...OWN_BRANDS }

/** Returns the brand's display name when it may be shown, from a slug or a name. */
export function publicBrandName(value: string | null | undefined): string | null {
  const wanted = (value ?? '').trim().toLowerCase()
  if (!wanted) return null
  for (const [slug, name] of Object.entries(PUBLIC_BRANDS)) {
    if (slug === wanted || name.toLowerCase() === wanted) return name
  }
  return null
}

/** Manufacturer pages. ALKOTA has its own pages, and Peak Bikes needs none. */
export function hasPublicBrandPage(slug: string): boolean {
  return Object.hasOwn(PUBLIC_MANUFACTURER_BRANDS, slug)
}

export function isPublicBrand(value: string | null | undefined): boolean {
  return publicBrandName(value) !== null
}

/** The trade-in page stays hidden until Pete agrees how trade-ins work and sets TRADE_IN_OPEN=true. Server only. */
export function isTradeInOpen(): boolean {
  return process.env.TRADE_IN_OPEN === 'true'
}
