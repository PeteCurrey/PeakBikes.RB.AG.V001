import type { Metadata } from 'next'
import { JsonLd } from '@/components/seo/JsonLd'
import { getOpeningHours } from '@/lib/services/slots'
import { shopJsonLd, webSiteJsonLd } from '@/lib/storefront/structured-data'
import HomePage from '@/views/HomePage.jsx'
import { isMobileServiceLive } from '@/config/facts'
import { searchCatalogue } from '@/lib/storefront/catalogue'
import { getWorkshopServices } from '@/lib/services/catalog'
import { formatSlotDay, formatSlotTime } from '@/lib/services/shared'
import { getNextSlot } from '@/lib/services/slots'

export const metadata: Metadata = {
  title: 'Bike shop and workshop in Chesterfield | Peak Bikes',
  description: 'Buy bikes, parts, helmets and clothing, and book bike servicing and repairs at our Chesterfield workshop. See every price online.',
  alternates: { canonical: '/' },
}

/** The four services most people compare. The full list is one tap away. */
const FEATURED = ['essential-service', 'standard-service', 'performance-service', 'premium-strip-rebuild']

export default async function Page() {
  const [list, shop, hours] = await Promise.all([getWorkshopServices(), searchCatalogue({ limit: 4 }), getOpeningHours()])
  const services = list ?? []
  const plans = services.filter((service) => FEATURED.includes(service.slug))
  const next = plans[0]?.maxMinutes ? await getNextSlot(plans[0].maxMinutes) : null
  return (
    <>
      <JsonLd data={shopJsonLd(hours)} />
      <JsonLd data={webSiteJsonLd()} />
      <HomePage shopOpen={shop.available} featured={shop.products} plans={plans} nextSlot={next ? `${formatSlotDay(next)} at ${formatSlotTime(next)}` : null} mobileLive={isMobileServiceLive()} />
    </>
  )
}
