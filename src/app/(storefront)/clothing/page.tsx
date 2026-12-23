import { listMetadata, ShopList } from '@/components/shop/ShopList'
import type { RawParams } from '@/lib/storefront/list-query'

export const metadata = listMetadata('/clothing')

export default function Page({ searchParams }: { searchParams: Promise<RawParams> }) {
  return <ShopList path="/clothing" searchParams={searchParams} />
}
