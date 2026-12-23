import type { WorkshopService } from './shared'

/** Fitting for one product: the price of doing one, and of doing two where that is a separate job. */
export interface FittingJob { slug: string; name: string; priceGbp: number; minMinutes: number | null; maxMinutes: number | null }
export interface FittingOffer { fits: string; single: FittingJob; pair: FittingJob | null }

const asJob = (service: WorkshopService): FittingJob => ({
  slug: service.slug, name: service.name, priceGbp: service.priceGbp, minMinutes: service.minMinutes, maxMinutes: service.maxMinutes,
})

export function fittingFor(services: WorkshopService[], fits: string | null | undefined): FittingOffer | null {
  if (!fits) return null
  const jobs = services.filter((service) => service.fits === fits && service.bookingMode === 'instant' && service.priceType === 'fixed')
  const single = jobs.find((job) => job.pairSlug) ?? jobs[0]
  if (!single) return null
  const pair = jobs.find((job) => job.slug === single.pairSlug)
  return { fits, single: asJob(single), pair: pair ? asJob(pair) : null }
}

/** One visit is one bike, so at most two brake pads or tyres, and one of anything else. */
export const fittingLimit = (offer: FittingOffer) => (offer.pair ? 2 : 1)

/** The jobs to book for parts in one basket. Two tyres bought separately still get the pair price. */
export function fittingJobs(items: { offer: FittingOffer; qty: number }[]): FittingJob[] {
  const byKind = new Map<string, { offer: FittingOffer; qty: number }>()
  for (const { offer, qty } of items) byKind.set(offer.fits, { offer, qty: (byKind.get(offer.fits)?.qty ?? 0) + qty })
  return [...byKind.values()].map(({ offer, qty }) => (qty > 1 && offer.pair ? offer.pair : offer.single))
}
