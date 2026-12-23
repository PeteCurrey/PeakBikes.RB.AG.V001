/** Delivery prices by area and by size of parcel. Safe in the browser: no database here. */
export interface DeliveryZone { id: string; name: string; prefixes: string[]; sortOrder: number }
export interface DeliveryRate {
  id: string; zoneId: string; name: string; priceGbp: number; freeFromGbp: number | null
  classes: string[]; notFreeFor: string[]; perItem: boolean; daysMin: number | null; daysMax: number | null
}
export interface DeliveryRules { zones: DeliveryZone[]; rates: DeliveryRate[]; collectionEnabled: boolean; supplierBufferDays: number; handoverMinutes: number }
export interface DeliveryLine { shippingClass: string; qty: number; lineTotalGbp: number; leadTimeDays?: number | null }
export type DeliveryQuote =
  | { available: true; priceGbp: number; name: string; zone: string; estimate: string | null }
  | { available: false; reason: string; zone: string | null }

const POSTCODE = /^([A-Z]{1,2})(\d{1,2})([A-Z]?)\s*(\d[A-Z]{2})?$/
/** "s41 7jd" gives { area: "S", district: 41 }. Null when it is not a UK postcode. */
export function parsePostcode(text: string): { area: string; district: number; full: boolean } | null {
  const squashed = text.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const spaced = squashed.length > 4 ? `${squashed.slice(0, -3)} ${squashed.slice(-3)}` : squashed
  const match = spaced.match(POSTCODE)
  return match ? { area: match[1], district: Number(match[2]), full: Boolean(match[4]) } : null
}

/** A prefix is an area (BT), a district (KA27) or a range of districts (PA20-49). */
function covers(prefix: string, postcode: { area: string; district: number }): boolean {
  const match = prefix.trim().toUpperCase().match(/^([A-Z]{1,2})(?:(\d{1,2})(?:-(\d{1,2}))?)?$/)
  if (!match || match[1] !== postcode.area) return false
  if (!match[2]) return true
  return postcode.district >= Number(match[2]) && postcode.district <= Number(match[3] ?? match[2])
}

/** The first area that lists the postcode, or the area with no list, which is everywhere else. */
export function zoneFor(zones: DeliveryZone[], text: string): DeliveryZone | null {
  const postcode = parsePostcode(text)
  if (!postcode) return null
  const ordered = [...zones].sort((a, b) => a.sortOrder - b.sortOrder)
  return ordered.find((zone) => zone.prefixes.some((prefix) => covers(prefix, postcode))) ?? ordered.find((zone) => zone.prefixes.length === 0) ?? null
}
export const mainZone = (zones: DeliveryZone[]) => zones.find((zone) => zone.prefixes.length === 0) ?? null

const days = (min: number, max: number) => (min === max ? `${min} ${min === 1 ? 'day' : 'days'}` : `${min} to ${max} days`)

/** Several sizes in one order are charged at the dearest single rate, never added together. */
export function quoteDelivery(rules: DeliveryRules, zone: DeliveryZone | null, lines: DeliveryLine[], goodsGbp?: number): DeliveryQuote {
  if (!zone) return { available: false, reason: 'Enter a full UK postcode to see delivery.', zone: null }
  const goods = goodsGbp ?? lines.reduce((sum, line) => sum + line.lineTotalGbp, 0)
  let top: { price: number; rate: DeliveryRate } | null = null
  for (const shippingClass of new Set(lines.map((line) => line.shippingClass))) {
    const rate = rules.rates.find((item) => item.zoneId === zone.id && item.classes.includes(shippingClass))
    if (!rate) return { available: false, reason: `We do not deliver everything in this order to ${zone.name} online yet. Ask us for a price.`, zone: zone.name }
    const count = lines.filter((line) => line.shippingClass === shippingClass).reduce((sum, line) => sum + line.qty, 0)
    const free = rate.freeFromGbp !== null && goods >= rate.freeFromGbp && !rate.notFreeFor.includes(shippingClass)
    const price = free ? 0 : Math.round(rate.priceGbp * (rate.perItem ? count : 1) * 100) / 100
    if (!top || price > top.price) top = { price, rate }
  }
  if (!top) return { available: false, reason: 'There is nothing to deliver.', zone: zone.name }
  const waiting = Math.max(0, ...lines.map((line) => line.leadTimeDays ?? 0))
  const known = top.rate.daysMin !== null && top.rate.daysMax !== null && lines.every((line) => line.leadTimeDays !== null)
  return {
    available: true, priceGbp: top.price, name: top.rate.name, zone: zone.name,
    estimate: known ? days(top.rate.daysMin! + waiting, top.rate.daysMax! + waiting) : null,
  }
}

/** What a small parcel costs on the mainland, for the header and basket. Null when no price is set. */
export function standardDelivery(rules: DeliveryRules): { priceGbp: number; freeFromGbp: number | null } | null {
  const zone = mainZone(rules.zones)
  const rate = rules.rates.find((item) => item.zoneId === zone?.id && item.classes.includes('standard'))
  return rate ? { priceGbp: rate.priceGbp, freeFromGbp: rate.freeFromGbp } : null
}
