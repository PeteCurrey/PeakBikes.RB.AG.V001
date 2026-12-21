import { NextResponse } from 'next/server'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { getCustomerOrders } from '@/lib/customer/orders'

export async function GET(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const { searchParams } = new URL(req.url)
    const page = Number(searchParams.get('page') || '1')
    const pageSize = Number(searchParams.get('pageSize') || '10')

    const result = await getCustomerOrders({
      customerId: customer.id,
      page: Number.isFinite(page) ? page : 1,
      pageSize: Number.isFinite(pageSize) ? pageSize : 10,
    })

    return NextResponse.json(
      { ok: true, ...result },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load orders.' }, { status: 500 })
  }
}
