import React from 'react'
import { MobileShopSubnav } from '@/components/services/MobileShopSubnav'

export default function MobileBikeShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pt-[112px]">
      <MobileShopSubnav />
      {children}
    </div>
  )
}
