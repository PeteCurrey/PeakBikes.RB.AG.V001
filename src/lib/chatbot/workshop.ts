/**
 * The workshop questions Sam can answer without an AI model: opening hours, what a
 * service costs, free times, faults described in the customer's own words, and
 * where their order or repair has got to. Every answer comes from ShopData.
 */
import { WORKSHOP_ADDRESS_LINE } from '../../config/facts.ts'
import { formatServiceDuration, formatServicePrice, formatSlotDay, formatSlotTime, isPackage, type WorkshopService } from '../services/shared.ts'
import type { ShopData } from './shop-data.ts'

export interface ChatLink { label: string; href: string }
export interface WorkshopAnswer {
  reply: string
  intent: string
  quickReplies: string[]
  links: ChatLink[]
  showHandoffForm: boolean
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const answer = (intent: string, reply: string, extra: Partial<WorkshopAnswer> = {}): WorkshopAnswer => ({
  intent, reply, quickReplies: [], links: [], showHandoffForm: false, ...extra,
})

export const bookingPath = (slugs: string[] = []) =>
  `/services/workshop-booking${slugs.length ? `?${slugs.map((slug) => `service=${encodeURIComponent(slug)}`).join('&')}` : ''}`

export const bookingLink = (data: ShopData, slugs: string[] = []): ChatLink =>
  data.bookingOpen() ? { label: 'Book this in', href: bookingPath(slugs) } : { label: 'Services and prices', href: '/services' }

export const serviceLine = (s: WorkshopService) =>
  [`**${s.name}**: ${formatServicePrice(s)}`, formatServiceDuration(s), 'parts extra'].filter(Boolean).join(', ')

const SKIP = new Set(['bike', 'the', 'and', 'for', 'with', 'what', 'need', 'keep', 'keeps', 'when', 'have', 'has', 'does', 'not', 'can', 'you', 'how', 'much', 'its', 'are', 'but', 'from', 'into', 'out'])
const stem = (word: string) => word.replace(/(ing|ed|es|s)$/, '').replace(/(.)\1$/, '$1')
const words = (text: string) => text.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !SKIP.has(w)).map(stem)

/** Jobs whose recorded symptoms share at least two words with what the customer said. */
export function matchSymptoms(services: WorkshopService[], message: string): WorkshopService[] {
  const said = new Set(words(message))
  const electric = /\be.?(bike|mtb)|electric/i.test(message)
  const child = /\b(kid|child|son|daughter)/i.test(message)
  return services
    .filter((service) => (electric || !/^e-?bike/i.test(service.name)) && (child || !/^kids?\b/i.test(service.name)))
    .map((service) => ({
      service,
      score: Math.max(0, ...[...service.symptoms, ...service.alsoKnownAs].map((s) => words(s).filter((w) => said.has(w)).length)),
    }))
    .filter((m) => m.score >= 2)
    // Of two equally good matches, the single job comes before the full service
    .sort((a, b) => b.score - a.score || Number(isPackage(a.service)) - Number(isPackage(b.service)) || (a.service.priceGbp ?? 0) - (b.service.priceGbp ?? 0))
    .slice(0, 3)
    .map((m) => m.service)
}

async function hours(data: ShopData): Promise<WorkshopAnswer> {
  const open = await data.openingHours()
  const when = open.length
    ? `Our workshop hours:\n${open.map((h) => `${DAYS[h.weekday]}: ${h.opens} to ${h.closes}`).join('\n')}`
    : 'We haven’t published opening hours yet, so please check with us before you travel.'
  return answer('opening_hours', `${when}\n\nWe’re at ${WORKSHOP_ADDRESS_LINE}.`, { showHandoffForm: open.length === 0 })
}

async function account(data: ShopData): Promise<WorkshopAnswer> {
  const mine = await data.account()
  if (!mine) {
    return answer('account_sign_in', 'Sign in and I can show you where your order or repair has got to.', {
      links: [{ label: 'Sign in', href: '/account/login' }], quickReplies: ['Talk to a human'],
    })
  }
  const lines = [
    ...mine.orders.slice(0, 3).map((o) => `Order ${o.number} (${o.placed}): ${o.status.replace(/_/g, ' ')}`),
    ...mine.jobs.slice(0, 3).map((j) => `Workshop job ${j.reference}, ${j.title}: ${j.status.replace(/_/g, ' ')}`),
  ]
  return answer('account_status', lines.length ? lines.join('\n') : 'I can’t see any orders or workshop jobs on your account yet.', {
    links: [{ label: 'My account', href: '/account' }, ...mine.jobs.slice(0, 2).map((j) => ({ label: `Job ${j.reference}`, href: j.link }))],
  })
}

async function booking(data: ShopData, matched: WorkshopService[]): Promise<WorkshopAnswer> {
  if (!data.bookingOpen()) {
    return answer('booking_closed', 'Online booking isn’t open yet. You can see what we do and what it costs, or leave your details and we’ll come back to you.', {
      links: [{ label: 'Services and prices', href: '/services' }], showHandoffForm: true,
    })
  }
  const slugs = matched.slice(0, 1).map((s) => s.slug)
  const slots = slugs.length ? await data.freeSlots(slugs) : []
  const free = slots.length
    ? `The next free times for ${matched[0].name}:\n${slots.slice(0, 4).map((s) => `${formatSlotDay(s)} at ${formatSlotTime(s)}`).join('\n')}`
    : 'Choose your service on the booking page and you’ll see the free times.'
  return answer('booking', free, { links: [bookingLink(data, slugs)] })
}

/** A workshop answer, or null when the question is about something else. */
export async function workshopAnswer(message: string, data: ShopData, engineUnsure: boolean): Promise<WorkshopAnswer | null> {
  const text = message.toLowerCase()
  if (/\b(opening (hours|times)|what time.*(open|close)|when.*(open|close)|are you open)\b/.test(text)) return hours(data)
  if (/\b(where('s| is)? my|track my|status of my|is my (bike|order|repair)|my (order|repair|booking))\b/.test(text)) return account(data)

  const asksBooking = /\b(book|booking|appointment|slots?|times? (are )?free|free times?|drop.{0,6}off|bring (it|my bike) in)\b/.test(text)
  const asksService = /\b(service|servicing|workshop|repair|tune.?up|puncture|bleed|fix)\b/.test(text)
  const asksPrice = /\b(how much|price|cost|charge)/.test(text)
  if (!asksBooking && !asksService && !engineUnsure) return null

  const services = await data.services()
  if (!services) return asksBooking || asksService ? answer('services_unavailable', 'I can’t read the workshop price list just now. Please try again shortly.', { showHandoffForm: true }) : null
  const named = services.filter((service) => text.includes(service.name.toLowerCase()))
  const matched = named.length ? named : matchSymptoms(services, message)

  if (asksBooking) return booking(data, matched)
  if (matched.length) {
    return answer('symptom_match', `That sounds like a job for the workshop. The closest match:\n${matched.map(serviceLine).join('\n')}\n\nIf brakes, wheels or the frame might be unsafe, don’t ride it until we’ve looked.`, {
      links: [bookingLink(data, [matched[0].slug])], quickReplies: [...(data.bookingOpen() ? [`What times are free for ${matched[0].name}?`] : []), 'Talk to a human'],
    })
  }
  if (asksService && (asksPrice || /\bservice\b/.test(text))) {
    const packages = services.filter(isPackage)
    if (packages.length) {
      return answer('service_prices', `Our service packages:\n${packages.map(serviceLine).join('\n')}`, {
        links: [bookingLink(data)], quickReplies: ['My gears keep slipping', 'My brakes are squealing'],
      })
    }
  }
  return null
}
