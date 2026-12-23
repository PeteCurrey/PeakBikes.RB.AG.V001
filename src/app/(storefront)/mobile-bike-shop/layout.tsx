import React from 'react'
import { isMobileServiceLive } from '@/config/facts'
import { MobileShopSubnav } from '@/components/services/MobileShopSubnav'

export const dynamic = 'force-dynamic'

export default function MobileBikeShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pt-[112px]">
      {isMobileServiceLive() && <MobileShopSubnav />}
      {children}
    </div>
  )
}
