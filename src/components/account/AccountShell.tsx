'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  User,
  X,
} from 'lucide-react'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'

interface AccountShellProps {
  customer: {
    id: string
    email: string
    firstName: string | null
    lastName: string | null
  }
  children: React.ReactNode
}

const NAV_ITEMS = [
  { href: '/account', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/account/orders', label: 'My Orders', icon: Package, exact: false },
  { href: '/account/addresses', label: 'Addresses', icon: MapPin, exact: false },
  { href: '/account/profile', label: 'Profile & Privacy', icon: User, exact: false },
]

export function AccountShell({ customer, children }: AccountShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const displayName =
    [customer.firstName, customer.lastName].filter(Boolean).join(' ') ||
    customer.email.split('@')[0]

  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')

  const handleSignOut = async () => {
    setSigningOut(true)
    const supabase = createSupabaseBrowserClient()
    if (supabase) {
      await supabase.auth.signOut()
    }
    router.push('/account/login')
    router.refresh()
  }

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <div className="min-h-screen bg-av-canvas text-av-ivory flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-16 border-b border-pb-border bg-av-abyss/90 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden w-10 h-10 flex items-center justify-center border border-pb-border rounded-sm text-av-mist hover:text-av-ivory"
              aria-label="Toggle account navigation"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            <Link href="/" className="flex items-center gap-3 hover:opacity-85 transition-opacity">
              <Image src="/peak-bikes-logo.png" alt="Peak Bikes" width={120} height={32} className="h-8 w-auto object-contain" priority />
              <span className="hidden sm:inline-block h-4 w-px bg-pb-border" />
              <span className="hidden sm:inline-block text-[11px] uppercase tracking-[0.18em] text-av-mist">
                Rider Portal
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              href="/bikes"
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] text-av-mist hover:text-av-ivory transition-colors"
            >
              <ArrowLeft size={13} />
              <span className="hidden sm:inline">Back to Storefront</span>
              <span className="sm:hidden">Store</span>
            </Link>

            <div className="h-4 w-px bg-pb-border" />

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-sm bg-av-accent/15 border border-av-accent/40 text-av-accent text-xs flex items-center justify-center">
                {initials || 'PB'}
              </div>
              <div className="hidden md:block text-right">
                <div className="text-xs text-av-ivory leading-tight">{displayName}</div>
                <div className="text-[11px] text-av-graphite leading-tight">{customer.email}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="h-9 px-3 rounded-sm border border-pb-border text-xs uppercase tracking-[0.1em] text-av-mist hover:text-av-ivory hover:border-av-accent/50 transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <LogOut size={13} />
              <span className="hidden sm:inline">{signingOut ? 'Signing out' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 flex gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-60 shrink-0">
          <nav aria-label="Account navigation" className="sticky top-24 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href, item.exact)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-sm text-xs uppercase tracking-[0.14em] transition-colors border ${
                    active
                      ? 'bg-av-panel border-av-accent/50 text-av-ivory'
                      : 'border-transparent text-av-mist hover:text-av-ivory hover:bg-av-panel/60'
                  }`}
                >
                  <Icon size={15} className={active ? 'text-av-accent' : 'text-av-graphite'} />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>
        </aside>

        {/* Mobile Drawer Navigation */}
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-av-abyss/80 backdrop-blur-sm" onClick={() => setMobileOpen(false)}>
            <div
              className="w-72 h-full bg-av-panel border-r border-pb-border p-5 space-y-2"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="pb-4 mb-4 border-b border-pb-border">
                <div className="text-sm text-av-ivory">{displayName}</div>
                <div className="text-xs text-av-graphite">{customer.email}</div>
              </div>
              <nav aria-label="Mobile account navigation" className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon
                  const active = isActive(item.href, item.exact)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-3 rounded-sm text-xs uppercase tracking-[0.14em] transition-colors border ${
                        active
                          ? 'bg-av-raised border-av-accent/50 text-av-ivory'
                          : 'border-transparent text-av-mist hover:text-av-ivory'
                      }`}
                    >
                      <Icon size={15} className={active ? 'text-av-accent' : 'text-av-graphite'} />
                      <span>{item.label}</span>
                    </Link>
                  )
                })}
              </nav>
            </div>
          </div>
        )}

        {/* Content */}
        <main className="flex-1 min-w-0 pb-12">{children}</main>
      </div>
    </div>
  )
}
