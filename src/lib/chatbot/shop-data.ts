/**
 * Everything Sam may look up. The assistant only ever sees the shop through this,
 * so tests can pass a fake and nothing here can change an order or a booking.
 */
import type { StorefrontProduct } from '@/lib/storefront/catalogue'
import type { WorkshopService } from '@/lib/services/shared'

export interface AccountSummary {
  firstName: string
  orders: { number: string; placed: string; status: string; payment: string; total: number; tracking: string | null }[]
  jobs: { reference: string; title: string; status: string; startsAt: string | null; link: string }[]
  bikes: { name: string; type: string }[]
}

export interface ShopData {
  searchProducts(query: { q: string; maxPrice?: number }): Promise<StorefrontProduct[] | null>
  product(slug: string): Promise<StorefrontProduct | null>
  /** Null when the price list cannot be read. */
  services(): Promise<WorkshopService[] | null>
  bookingOpen(): boolean
  openingHours(): Promise<{ weekday: number; opens: string; closes: string }[]>
  /** First free start times for these jobs. Empty when there are none or no diary is set. */
  freeSlots(serviceSlugs: string[]): Promise<string[]>
  /** Null unless the customer is signed in. Never takes an id from the conversation. */
  account(): Promise<AccountSummary | null>
}
