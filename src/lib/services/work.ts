import type { SupabaseClient } from '@supabase/supabase-js'
import { checkMobilePostcodeCoverage, type MobileServiceArea } from './areas'
import { getWorkshopServices } from './catalog'
import { needsMotorSystem, quoteWork, type Quote, type ServiceChannel, type WorkshopService } from './shared'
import { getEbikeSystems, getWorkshopSettings, type WorkshopSettings } from './slots'

export interface PreparedWork {
  quote: Quote
  area: MobileServiceArea | null
  postcode: string | null
  settings: WorkshopSettings
  services: WorkshopService[]
  /** E-bike packages need a motor system we have agreed to work on. */
  bookable: boolean
}

/** Prices the chosen jobs from the database. Used for slots, bookings and fitting alike. */
export async function prepareWork(
  db: SupabaseClient,
  input: { channel: ServiceChannel; services: string[]; postcode?: string | null; motorSystem?: string | null; boughtPartFor?: string[] }
): Promise<PreparedWork | { error: string; status: number }> {
  const [services, settings] = await Promise.all([getWorkshopServices(), getWorkshopSettings(db)])
  if (!services) return { error: 'Workshop prices are unavailable at the moment. Please try again shortly.', status: 503 }

  let area: MobileServiceArea | null = null
  let postcode: string | null = null
  if (input.channel === 'mobile') {
    const coverage = await checkMobilePostcodeCoverage(input.postcode ?? '')
    if (!coverage.covered || !coverage.area) return { error: coverage.message, status: 422 }
    area = coverage.area
    postcode = coverage.normalizedPostcode
  }

  const quote = quoteWork(services, input.services, {
    channel: input.channel, area, assessmentMinutes: settings.assessmentMinutes, boughtPartFor: input.boughtPartFor,
  })
  if ('error' in quote) return { error: quote.error, status: 400 }

  const bookable =
    !needsMotorSystem(services, input.services) ||
    Boolean(input.motorSystem && (await getEbikeSystems(db)).includes(input.motorSystem))
  return { quote, area, postcode, settings, services, bookable }
}

/** The lines saved on a job. Work that needs an assessment has no agreed price yet. */
export function jobLines(quote: Quote, services: WorkshopService[]) {
  const mode = new Map(services.map((service) => [service.slug, service.bookingMode]))
  return [
    ...quote.lines.map((line) => {
      const assess = mode.get(line.slug) === 'assessment_first'
      return {
        line_type: 'labour', service_id: line.serviceId, description: line.name,
        unit_price_gbp: assess ? null : line.priceGbp, list_price_gbp: line.listPriceGbp,
        price_note: line.note, status: assess ? 'draft' : 'agreed',
      }
    }),
    ...quote.fees.map((fee) => ({ line_type: 'fee', description: fee.label, unit_price_gbp: fee.amountGbp })),
  ]
}
