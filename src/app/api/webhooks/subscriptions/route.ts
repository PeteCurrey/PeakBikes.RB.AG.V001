import { NextResponse } from 'next/server'
import {
  constructStripeSubscriptionEvent,
  processStripeSubscriptionEvent,
} from '@/lib/payments/stripe-billing'

export async function POST(req: Request) {
  const rawBody = await req.text()
  const sigHeader = req.headers.get('stripe-signature')

  const verified = constructStripeSubscriptionEvent({
    rawBody,
    signatureHeader: sigHeader,
  })

  if (verified.ok === false) {
    return NextResponse.json(
      { ok: false, error: verified.error, code: verified.code },
      { status: verified.status }
    )
  }

  const result = await processStripeSubscriptionEvent(verified.event)
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 })
  }

  return NextResponse.json({
    ok: true,
    deduplicated: Boolean(result.deduplicated),
    ignored: Boolean(result.ignored),
  })
}
