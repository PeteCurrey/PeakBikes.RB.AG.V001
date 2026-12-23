import { listMetadata, ShopList } from '@/components/shop/ShopList'
import type { RawParams } from '@/lib/storefront/list-query'

type Props = { searchParams: Promise<RawParams> }

/** The address bar holds the filters, so this is built for each visit from answers kept for a minute. */
export const dynamic = 'force-dynamic'
export const generateMetadata = ({ searchParams }: Props) => listMetadata('/accessories', searchParams)

export default function Page({ searchParams }: Props) {
  return <ShopList path="/accessories" searchParams={searchParams} />
}
