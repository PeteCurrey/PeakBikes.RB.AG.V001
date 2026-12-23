import { listMetadata, ShopList } from '@/components/shop/ShopList'
import type { RawParams } from '@/lib/storefront/list-query'

type Props = { params: Promise<{ subcat: string }>; searchParams: Promise<RawParams> }

export const generateMetadata = async ({ params }: Props) => listMetadata(`/helmets/${(await params).subcat}`)

export default async function Page({ params, searchParams }: Props) {
  return <ShopList path={`/helmets/${(await params).subcat}`} searchParams={searchParams} />
}
