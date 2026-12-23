import { listMetadata, ShopList } from '@/components/shop/ShopList'
import type { RawParams } from '@/lib/storefront/list-query'

export const metadata = listMetadata('/bikes/all')

export default function Page({ searchParams }: { searchParams: Promise<RawParams> }) {
  return <ShopList path="/bikes/all" searchParams={searchParams} />
}
