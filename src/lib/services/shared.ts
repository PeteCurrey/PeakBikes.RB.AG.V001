import { z } from 'zod'

/** Everything here is safe in the browser. The booking form and the server share one quote. */

export type ServiceChannel = 'workshop' | 'mobile'
export type PriceType = 'fixed' | 'from' | 'free' | 'hourly'
export type BookingMode =
  | 'instant'
  | 'assessment_first'
  | 'hidden_duplicate'
  | 'hidden_until_capability_confirmed'
  | 'staff_only'

export interface ServiceCategory {
  slug: string
  name: string
  description: string | null
}

export interface WorkshopService {
  id: string
  slug: string
  name: string
  category: string
  summary: string
  symptoms: string[]
  included: string[]
  extra: string[]
  bikeTypes: string[]
  mobile: boolean
  priceGbp: number
  mobilePriceGbp: number | null
  priceType: PriceType
  minMinutes: number | null
  maxMinutes: number | null
  bookingMode: BookingMode
  fits: string | null
  freeFittingWith: string[]
  packagePrices: Record<string, number>
  pairSlug: string | null
  /** Names of duplicate jobs, kept so a search still finds this one. */
  alsoKnownAs: string[]
}

export const PACKAGES = 'packages'
export const isPackage = (service: Pick<WorkshopService, 'category'>) => service.category === PACKAGES
const isEbikePackage = (service: WorkshopService) => isPackage(service) && service.slug.startsWith('ebike-')

export const SERVICE_BIKE_TYPES = [
  { value: 'mtb', label: 'Mountain' },
  { value: 'road', label: 'Road' },
  { value: 'gravel', label: 'Gravel' },
  { value: 'hybrid', label: 'Hybrid or commuter' },
  { value: 'ebike', label: 'E-bike' },
  { value: 'emtb', label: 'Electric mountain' },
  { value: 'kids', label: 'Kids' },
] as const
export const bikeTypeLabel = (value: string) =>
  SERVICE_BIKE_TYPES.find((type) => type.value === value)?.label ?? value

export const PREFERRED_WINDOWS = ['Any time', 'Morning', 'Afternoon'] as const

const pounds = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })
export const gbp = (value: number) => pounds.format(value).replace(/\.00$/, '')

export function formatServicePrice(service: Pick<WorkshopService, 'priceGbp' | 'priceType'>): string {
  if (service.priceType === 'free') return 'Free'
  return `${service.priceType === 'from' ? 'From ' : ''}${gbp(service.priceGbp)}`
}

function minutesText(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours && `${hours} hr`, rest && `${rest} min`].filter(Boolean).join(' ')
}
export function formatServiceDuration(service: Pick<WorkshopService, 'minMinutes' | 'maxMinutes'>): string | null {
  const { minMinutes: min, maxMinutes: max } = service
  if (!max) return null
  if (!min || min === max) return minutesText(max)
  return max < 60 ? `${min} to ${max} min` : `${minutesText(min)} to ${minutesText(max)}`
}

// --- The quote ---------------------------------------------------------------------------

export interface QuoteLine {
  serviceId: string
  slug: string
  name: string
  priceGbp: number
  listPriceGbp: number
  priceType: PriceType
  note: string | null
}
export interface Quote {
  lines: QuoteLine[]
  fees: { label: string; amountGbp: number }[]
  labourGbp: number
  totalGbp: number
  /** True when a "from" price is in the list, so the total can change. */
  isFrom: boolean
  needsAssessment: boolean
  minutes: number
  title: string
}
export interface QuoteOptions {
  channel: ServiceChannel
  assessmentMinutes: number
  area?: { travelSurchargeGbp: number; minimumBookingGbp: number | null } | null
  /** Jobs that fit a part bought from us, which some packages then fit free. */
  boughtPartFor?: string[]
}

const round = (value: number) => Math.round(value * 100) / 100

export function quoteWork(services: WorkshopService[], slugs: string[], options: QuoteOptions): Quote | { error: string } {
  const bySlug = new Map(services.map((service) => [service.slug, service]))
  const counts = new Map<string, number>()
  for (const slug of slugs) counts.set(slug, (counts.get(slug) ?? 0) + 1)

  const chosen: WorkshopService[] = []
  for (const [slug, count] of counts) {
    const service = bySlug.get(slug)
    if (!service || !['instant', 'assessment_first'].includes(service.bookingMode)) return { error: 'That job is not available to book.' }
    // Two of the same single job are charged at the pair price
    const pair = count > 1 && service.pairSlug ? bySlug.get(service.pairSlug) : undefined
    const job = pair ?? service
    if (!chosen.some((other) => other.slug === job.slug)) chosen.push(job)
  }
  if (chosen.length === 0) return { error: 'Choose a service first.' }
  // The pair already covers the single
  const jobs = chosen.filter((job) => !job.pairSlug || !chosen.some((other) => other.slug === job.pairSlug))

  const packages = jobs.filter(isPackage)
  if (packages.length > 1) return { error: 'Choose one package for each bike.' }
  if (options.channel === 'mobile' && jobs.some((job) => !job.mobile)) {
    return { error: 'One of those jobs has to be done in our workshop.' }
  }
  const pack = packages[0]

  let minutes = 0
  let assessing = false
  const lines = jobs.map((job): QuoteLine => {
    const list = options.channel === 'mobile' ? (job.mobilePriceGbp ?? job.priceGbp) : job.priceGbp
    let price = list
    let note: string | null = null
    if (pack && job !== pack) {
      const withPackage = job.packagePrices[pack.slug]
      if (options.boughtPartFor?.includes(job.slug) && job.freeFittingWith.includes(pack.slug)) {
        price = 0
        note = `Free fitting with your ${pack.name}`
      } else if (withPackage !== undefined && withPackage < list) {
        price = withPackage
        note = withPackage === 0 ? `Included in your ${pack.name}` : `Price with your ${pack.name}`
      }
    }
    if (job.bookingMode === 'assessment_first') assessing = true
    else if (price > 0 || job === pack || job.priceType === 'free') minutes += job.maxMinutes ?? 0
    return { serviceId: job.id, slug: job.slug, name: job.name, priceGbp: price, listPriceGbp: list, priceType: job.priceType, note }
  })

  const labourGbp = round(lines.reduce((sum, line) => sum + line.priceGbp, 0))
  const fees: Quote['fees'] = []
  if (options.channel === 'mobile' && options.area) {
    const minimum = options.area.minimumBookingGbp ?? 0
    if (labourGbp < minimum) fees.push({ label: `Top-up to our ${gbp(minimum)} minimum for a visit`, amountGbp: round(minimum - labourGbp) })
    if (options.area.travelSurchargeGbp > 0) fees.push({ label: 'Call-out fee', amountGbp: options.area.travelSurchargeGbp })
  }
  return {
    lines,
    fees,
    labourGbp,
    totalGbp: round(labourGbp + fees.reduce((sum, fee) => sum + fee.amountGbp, 0)),
    isFrom: lines.some((line) => line.priceType === 'from'),
    needsAssessment: assessing,
    minutes: minutes + (assessing ? options.assessmentMinutes : 0),
    title: lines.map((line) => line.name).join(' + ').slice(0, 200),
  }
}

export const needsMotorSystem = (services: WorkshopService[], slugs: string[]) =>
  services.some((service) => slugs.includes(service.slug) && isEbikePackage(service))

/** Finds jobs by name, symptom or the name of a duplicate. Every word must match something. */
export function searchServices(services: WorkshopService[], query: string): WorkshopService[] {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 1)
  if (words.length === 0) return services
  // "squeal", "squeals" and "squealing" should all find "brakes squealing"
  const stem = (word: string) => (word.length > 4 ? word.replace(/(ing|ed|es|s|y)$/, '') : word)
  return services
    .map((service) => {
      const strong = [service.name, ...service.symptoms, ...service.alsoKnownAs].join(' ').toLowerCase()
      const weak = service.summary.toLowerCase()
      const score = words.reduce((sum, word) => {
        if (Number.isNaN(sum)) return sum
        const root = stem(word)
        return strong.includes(root) ? sum + 2 : weak.includes(root) ? sum + 1 : NaN
      }, 0)
      return { service, score }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ service }) => service)
}

// --- Bookings and jobs -------------------------------------------------------------------

export const JOB_STAGES = [
  'checked_in', 'assessing', 'awaiting_approval', 'awaiting_parts', 'in_progress', 'quality_check', 'ready_to_collect', 'collected',
] as const
export const BOOKING_STATUSES = [
  'pending_payment', 'pending_review', 'confirmed', 'rescheduled', ...JOB_STAGES, 'completed', 'cancelled', 'rejected',
] as const
export type BookingStatus = (typeof BOOKING_STATUSES)[number]

const STATUS_LABELS: Record<BookingStatus, string> = {
  pending_payment: 'Waiting for payment',
  pending_review: 'Request received',
  confirmed: 'Booked',
  rescheduled: 'New date requested',
  checked_in: 'Checked in',
  assessing: 'Being assessed',
  awaiting_approval: 'Waiting for your approval',
  awaiting_parts: 'Waiting for parts',
  in_progress: 'Being worked on',
  quality_check: 'Final checks',
  ready_to_collect: 'Ready to collect',
  collected: 'Collected',
  completed: 'Finished',
  cancelled: 'Cancelled',
  rejected: 'Not accepted',
}
export const statusLabel = (status: string) => STATUS_LABELS[status as BookingStatus] ?? status.replace(/_/g, ' ')
/** The same words, seen from the shop's side of the counter. */
export const staffStatusLabel = (status: string) => statusLabel(status).replace('your approval', 'customer approval')
export const isClosed = (status: string) => ['collected', 'completed', 'cancelled', 'rejected'].includes(status)
export const canCustomerModifyBooking = (status: string) => ['pending_review', 'confirmed', 'rescheduled'].includes(status)

const LONDON = 'Europe/London'
export const formatSlotTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: LONDON })
export const formatSlotDay = (iso: string, short = false) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString('en-GB', {
    weekday: short ? 'short' : 'long', day: 'numeric', month: short ? 'short' : 'long', timeZone: LONDON,
  })
export const londonDate = (date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: LONDON }).format(date)

export function generateBookingReference(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(3))
  const code = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase()
  return `PB-BK-${londonDate().replace(/-/g, '')}-${code}`
}

const optionalText = (max: number) => z.string().trim().max(max).optional().nullable()
export const PHOTO_PATH = /^[0-9a-f-]{36}\.(jpg|png|webp)$/

export const serviceBookingCreateSchema = z
  .object({
    channel: z.enum(['workshop', 'mobile']),
    services: z.array(z.string().trim().max(120)).min(1, 'Choose a service first.').max(12),
    customerName: z.string().trim().min(2, 'Enter your name.').max(120),
    customerEmail: z.string().trim().email('Enter a valid email address.').max(160),
    customerPhone: z.string().trim().min(7, 'Enter a phone number.').max(30),
    bikeId: z.string().uuid().optional().nullable(),
    bikeType: z.string().trim().min(2, 'Choose your type of bike.').max(60),
    bikeName: optionalText(160),
    motorSystem: optionalText(80),
    notes: optionalText(3000),
    photoPaths: z.array(z.string().regex(PHOTO_PATH)).max(4).optional(),
    startsAt: z.string().datetime({ offset: true }).optional().nullable(),
    requestedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date.').optional().nullable(),
    requestedWindow: z.enum(PREFERRED_WINDOWS).optional().nullable(),
    reminderConsent: z.boolean().optional(),
    servicePostcode: optionalText(20),
    serviceAddressLine1: optionalText(200),
    serviceCity: optionalText(100),
    parkingAccessNotes: optionalText(1000),
    website_hp: z.string().max(100).optional(),
  })
  .superRefine((value, ctx) => {
    const need = (path: string, ok: unknown, message: string) => {
      if (!ok) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message })
    }
    if (value.channel === 'mobile') {
      need('servicePostcode', value.servicePostcode, 'Enter the postcode for the visit.')
      need('serviceAddressLine1', (value.serviceAddressLine1 ?? '').length > 3, 'Enter the address for the visit.')
      need('serviceCity', (value.serviceCity ?? '').length > 1, 'Enter the town for the visit.')
    }
    need('requestedDate', value.startsAt || value.requestedDate, 'Choose a time or a date.')
  })
