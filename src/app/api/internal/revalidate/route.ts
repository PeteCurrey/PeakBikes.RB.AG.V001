import { NextResponse } from 'next/server'
import { refreshStorefront } from '@/lib/storefront/refresh'

/** Clears every stored public page. For use after changing the database directly, which the site cannot see. */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ ok: false }, { status: 401 })
  refreshStorefront()
  return NextResponse.json({ ok: true })
}
