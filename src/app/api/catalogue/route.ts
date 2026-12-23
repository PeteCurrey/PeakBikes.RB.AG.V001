import { NextResponse } from 'next/server'
import { getProductsByIds, searchCatalogue } from '@/lib/storefront/catalogue'

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

/** ?q= searches the shop. ?ids=a,b returns those products as they are now. */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams
  const ids = params.get('ids')
  if (ids !== null) {
    const wanted = [...new Set(ids.split(',').filter((id) => UUID.test(id)))].slice(0, 60)
    try {
      return NextResponse.json({ ok: true, products: await getProductsByIds(wanted) })
    } catch (error: any) {
      console.error('[catalogue] ids failed', { message: error?.message })
      return NextResponse.json({ ok: false, error: 'The shop is not available at the moment.' }, { status: 503 })
    }
  }
  const q = (params.get('q') ?? '').trim().slice(0, 80)
  if (!q) return NextResponse.json({ ok: true, total: 0, products: [] })
  const result = await searchCatalogue({ q, limit: 9 })
  if (!result.available) return NextResponse.json({ ok: false, error: 'The shop is not available at the moment.' }, { status: 503 })
  return NextResponse.json({ ok: true, total: result.total, products: result.products })
}
