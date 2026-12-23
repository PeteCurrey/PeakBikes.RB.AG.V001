import HomePage from '@/views/HomePage.jsx'
import { isMobileServiceLive } from '@/config/facts'
import { searchCatalogue } from '@/lib/storefront/catalogue'
import { getWorkshopServices } from '@/lib/services/catalog'
import { formatSlotDay, formatSlotTime } from '@/lib/services/shared'
import { getNextSlot } from '@/lib/services/slots'

/** The four services most people compare. The full list is one tap away. */
const FEATURED = ['essential-service', 'standard-service', 'performance-service', 'premium-strip-rebuild']

export default async function Page() {
  const [list, shop] = await Promise.all([getWorkshopServices(), searchCatalogue({ limit: 4 })])
  const services = list ?? []
  const plans = services.filter((service) => FEATURED.includes(service.slug))
  const next = plans[0]?.maxMinutes ? await getNextSlot(plans[0].maxMinutes) : null
  return (
    <HomePage featured={shop.products} plans={plans} nextSlot={next ? `${formatSlotDay(next)} at ${formatSlotTime(next)}` : null} mobileLive={isMobileServiceLive()} />
  )
}
