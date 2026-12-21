import { NextResponse } from 'next/server'
import { getCustomerSessionContext } from '@/lib/customer/auth'

export async function GET() {
  const ctx = await getCustomerSessionContext()
  if (ctx.status !== 'authenticated' || !ctx.customer) {
    return NextResponse.json(
      { authenticated: false, status: ctx.status },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  }

  return NextResponse.json(
    {
      authenticated: true,
      customer: {
        id: ctx.customer.id,
        firstName: ctx.customer.firstName,
        lastName: ctx.customer.lastName,
        email: ctx.customer.email,
      },
    },
    { headers: { 'Cache-Control': 'private, no-store' } }
  )
}
