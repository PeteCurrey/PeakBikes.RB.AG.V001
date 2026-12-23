import { gbp, isPackage, type WorkshopService } from './shared.ts'

/** One page for each package and one for each type of repair: no page for every small job, and none for towns. */
export function servicePages(services: WorkshopService[]): { path: string }[] {
  const types = [...new Set(services.filter((service) => !isPackage(service)).map((service) => service.category))].filter(Boolean)
  return [
    ...services.filter(isPackage).map((service) => ({ path: `/services/${service.slug}` })),
    ...types.map((type) => ({ path: `/services/repairs/${type}` })),
  ]
}

/** "12 jobs, from £10", from the live price list. */
export function repairSummary(jobs: WorkshopService[]): string {
  const paid = jobs.filter((job) => job.priceGbp > 0).map((job) => job.priceGbp)
  return `${jobs.length} ${jobs.length === 1 ? 'job' : 'jobs'}${paid.length > 0 ? `, from ${gbp(Math.min(...paid))}` : ''}`
}
