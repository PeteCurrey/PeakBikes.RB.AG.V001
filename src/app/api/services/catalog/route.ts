import { NextResponse } from 'next/server'
import {
  getServiceCatalog,
  getServiceCategories,
  getServicePlans,
} from '@/lib/services/catalog'
import { getAvailableServiceSlots } from '@/lib/services/bookings'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const channel = searchParams.get('channel')
  const validChannel = channel === 'workshop' || channel === 'mobile' ? channel : undefined

  const [categories, plans, catalog, slots] = await Promise.all([
    getServiceCategories(),
    getServicePlans(validChannel),
    getServiceCatalog(validChannel === 'mobile' ? { operationMode: 'mobile_capable' } : undefined),
    validChannel ? getAvailableServiceSlots(validChannel) : Promise.resolve([]),
  ])

  return NextResponse.json({
    ok: true,
    categories,
    plans,
    catalog,
    slots,
  })
}
