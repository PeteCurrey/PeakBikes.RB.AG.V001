import React from 'react'
import { DeliveryEditor } from '@/components/admin/DeliveryEditor'
import { requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function ShippingPage() {
  await requireAdminSession('settings:read')
  const db = createSupabaseServiceClient()
  const [zones, rates, settings, classes] = db
    ? await Promise.all([
        db.from('shipping_zones').select('id, name, postcode_prefixes, sort_order').eq('is_active', true).order('sort_order', { ascending: false }),
        db.from('shipping_methods').select('*').eq('is_active', true).order('base_rate_gbp'),
        db.from('shop_settings').select('*').eq('id', true).maybeSingle(),
        db.from('product_variants').select('shipping_class').not('shipping_class', 'is', null).limit(1000),
      ])
    : []
  const ready = zones?.data && rates?.data && settings?.data
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-medium text-ink">Delivery and collection</h1>
        <p className="mt-1 text-body">Customers see these prices straight away. An area with no price for a parcel size cannot order it for delivery.</p>
      </div>
      {ready
        ? <DeliveryEditor zones={zones.data!} rates={rates!.data!} settings={settings!.data!} usedClasses={[...new Set((classes?.data ?? []).map((row: any) => row.shipping_class as string))]} />
        : <p className="text-body">Delivery settings are not available. Check that the latest database changes have been applied.</p>}
    </div>
  )
}
