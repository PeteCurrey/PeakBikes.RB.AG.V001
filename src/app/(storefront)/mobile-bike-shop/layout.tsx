import React from 'react'
import { isMobileServiceLive } from '@/config/facts'
import { MobileShopSubnav } from '@/components/services/MobileShopSubnav'


export default function MobileBikeShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pt-[var(--nav-height)]">
      {isMobileServiceLive() && <MobileShopSubnav />}
      {children}
    </div>
  )
}
