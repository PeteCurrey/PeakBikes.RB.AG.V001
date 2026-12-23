import { listMetadata, ShopList } from '@/components/shop/ShopList'
import type { RawParams } from '@/lib/storefront/list-query'

type Props = { params: Promise<{ subcat: string }>; searchParams: Promise<RawParams> }

export const dynamic = 'force-dynamic'
export const generateMetadata = async ({ params, searchParams }: Props) => listMetadata(`/helmets/${(await params).subcat}`, searchParams)

export default async function Page({ params, searchParams }: Props) {
  return <ShopList path={`/helmets/${(await params).subcat}`} searchParams={searchParams} />
}
