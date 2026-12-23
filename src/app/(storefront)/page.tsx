import HomePage from '@/views/HomePage.jsx'
import { isMobileServiceLive } from '@/config/facts'
import { getAvailableServiceSlots } from '@/lib/services/bookings'
import { getServicePlans } from '@/lib/services/catalog'

const slotDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

export default async function Page() {
  const [plans, slots] = await Promise.all([getServicePlans('workshop'), getAvailableServiceSlots('workshop')])
  const next = slots[0]
  return (
    <HomePage
      plans={plans}
      nextSlot={next ? `${slotDate.format(new Date(`${next.slotDate}T00:00:00Z`))}, ${next.windowLabel}` : null}
      mobileLive={isMobileServiceLive()}
    />
  )
}
