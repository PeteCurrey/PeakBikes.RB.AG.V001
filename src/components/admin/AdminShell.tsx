'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Search,
  Plus,
  Bell,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  ShieldCheck,
  ShieldAlert,
  LogOut,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react'
import { ADMIN_NAVIGATION, QUICK_CREATE_ITEMS, findNavItemByPath } from '@/lib/admin/navigation'
import { hasPermission, type PermissionKey } from '@/lib/admin/permissions'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'
import { AdminIcon } from './AdminIcon'
import { GlobalSearchModal } from './GlobalSearchModal'

export interface AdminShellProps {
  children: React.ReactNode
  isConfigured: boolean
  aal: 'aal1' | 'aal2'
  mfaEnrolled: boolean
  mfaRequired: boolean
  user: {
    id: string
    email: string
    fullName: string
    roles: { slug: string; name: string }[]
    permissions: PermissionKey[]
  }
}

export function AdminShell({
  children,
  isConfigured,
  aal,
  mfaEnrolled,
  mfaRequired,
  user,
}: AdminShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [quickCreateOpen, setQuickCreateOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient()
    if (supabase) {
      await supabase.auth.signOut()
    }
    router.push('/admin/login')
    router.refresh()
  }

  const activeNav = findNavItemByPath(pathname)
  const permittedQuickCreate = QUICK_CREATE_ITEMS.filter((item) =>
    hasPermission(user.permissions, item.permission)
  )

  const sidebarContent = (
    <div className="flex flex-col h-full bg-surface border-r border-line select-none">
      {/* Brand Header */}
      <div className="h-14 flex items-center justify-between px-3 border-b border-line shrink-0">
        <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded bg-brand/15 border border-brand/40 flex items-center justify-center text-brand text-xs font-normal shrink-0">
            PB
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm text-ink tracking-tight truncate">Peak Bikes</div>
              <div className="text-xs uppercase tracking-widest text-muted truncate">
                Commerce Admin
              </div>
            </div>
          )}
        </Link>
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:flex w-6 h-6 items-center justify-center rounded text-body hover:text-ink hover:bg-surface"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 text-body hover:text-ink"
          aria-label="Close navigation"
        >
          <X size={16} />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-5">
        {ADMIN_NAVIGATION.map((group) => {
          const visibleItems = group.items.filter((item) =>
            hasPermission(user.permissions, item.permission)
          )
          if (visibleItems.length === 0) return null

          return (
            <div key={group.section}>
              {!collapsed && (
                <div className="px-2.5 mb-1.5 text-xs uppercase tracking-[0.14em] text-muted">
                  {group.section}
                </div>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const isActive =
                    item.href === '/admin'
                      ? pathname === '/admin'
                      : pathname === item.href || pathname.startsWith(`${item.href}/`)

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? item.label : undefined}
                      className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded text-sm transition-colors ${
                        isActive
                          ? 'bg-brand/15 text-ink border border-brand/30'
                          : 'text-body hover:text-ink hover:bg-surface border border-transparent'
                      }`}
                    >
                      <AdminIcon
                        name={item.icon}
                        size={15}
                        className={isActive ? 'text-brand shrink-0' : 'text-muted shrink-0'}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      {/* Storefront Link */}
      <div className="p-2 border-t border-line shrink-0">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-2 px-2.5 py-1.5 rounded text-xs text-body hover:text-ink hover:bg-surface transition-colors"
        >
          <ExternalLink size={14} className="text-muted shrink-0" />
          {!collapsed && <span>View Public Storefront</span>}
        </Link>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-page text-ink flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-150 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-surface" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 max-w-[85vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Persistent Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-surface/95 backdrop-blur border-b border-line px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded border border-line text-body hover:text-ink"
              aria-label="Open menu"
            >
              <Menu size={16} />
            </button>

            {/* Global Search Trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2.5 px-3 py-1.5 w-56 sm:w-80 rounded bg-surface border border-line text-xs text-muted hover:border-brand/40 transition-colors"
            >
              <Search size={14} className="text-body shrink-0" />
              <span className="truncate flex-1 text-left">Search catalogue, orders, CRM...</span>
              <kbd className="hidden sm:inline px-1.5 py-0.5 text-xs rounded bg-page border border-line text-body">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Quick Create */}
            {permittedQuickCreate.length > 0 && (
              <div className="relative">
                <button
                  onClick={() => setQuickCreateOpen((v) => !v)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-brand text-white text-xs font-normal hover:bg-brand-dark transition-colors"
                >
                  <Plus size={14} />
                  <span className="hidden sm:inline">Quick Create</span>
                </button>
                {quickCreateOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setQuickCreateOpen(false)}
                    />
                    <div className="absolute right-0 mt-1.5 w-52 rounded bg-surface border border-line shadow-xl py-1 z-20">
                      {permittedQuickCreate.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setQuickCreateOpen(false)}
                          className="block px-3 py-2 text-xs text-body hover:text-ink hover:bg-sunken"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Notifications */}
            <Link
              href="/admin/notifications"
              className="p-2 rounded bg-surface border border-line text-body hover:text-ink transition-colors"
              title="Notifications"
            >
              <Bell size={15} />
            </Link>

            {/* MFA Status Pill */}
            <Link
              href={mfaEnrolled ? '/admin/mfa/verify' : '/admin/mfa/enroll'}
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs ${
                aal === 'aal2'
                  ? 'bg-success/10 border-success/30 text-success'
                  : mfaRequired
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-800'
                    : 'bg-surface border-line text-body'
              }`}
              title="MFA Assurance Level"
            >
              {aal === 'aal2' ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
              <span>{aal === 'aal2' ? 'MFA aal2' : mfaEnrolled ? 'MFA aal1' : 'MFA Unenrolled'}</span>
            </Link>

            {/* User Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2 px-2.5 py-1 rounded bg-surface border border-line hover:border-brand/40 transition-colors"
              >
                <div className="w-6 h-6 rounded-full bg-sunken flex items-center justify-center text-xs text-ink">
                  {user.fullName.slice(0, 2).toUpperCase()}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs text-ink leading-tight">{user.fullName}</div>
                  <div className="text-xs text-muted leading-tight">
                    {user.roles[0]?.name ?? 'Unassigned'}
                  </div>
                </div>
              </button>

              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-60 rounded bg-surface border border-line shadow-xl py-1.5 z-20">
                    <div className="px-3 py-2 border-b border-line">
                      <div className="text-xs text-ink truncate">{user.email}</div>
                      <div className="text-xs text-muted mt-0.5">
                        Assurance: {aal.toUpperCase()} · {mfaEnrolled ? 'TOTP Active' : 'No TOTP'}
                      </div>
                    </div>
                    <Link
                      href="/admin/mfa/enroll"
                      onClick={() => setUserMenuOpen(false)}
                      className="block px-3 py-2 text-xs text-body hover:text-ink hover:bg-sunken"
                    >
                      Security & MFA Settings
                    </Link>
                    {isConfigured && (
                      <button
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-700 hover:bg-sunken text-left"
                      >
                        <LogOut size={13} />
                        <span>Sign Out</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Awaiting Supabase Config Notice (Honest State Banner) */}
        {!isConfigured && (
          <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-2 flex items-center justify-between gap-3 text-xs text-amber-800">
            <div className="flex items-center gap-2">
              <AlertTriangle size={14} className="text-amber-800 shrink-0" />
              <span>
                <strong>Awaiting Supabase Configuration:</strong> Add your project credentials in{' '}
                <code className="px-1 py-0.5 rounded bg-surface text-amber-800">.env.local</code>{' '}
                and apply <code className="px-1 py-0.5 rounded bg-surface text-amber-800">supabase/migrations/</code>{' '}
                to activate live auth, MFA, audit logs, and database persistence.
              </span>
            </div>
          </div>
        )}

        {/* Breadcrumb Bar */}
        <div className="px-6 py-2.5 border-b border-line bg-page flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-muted">
            <Link href="/admin" className="hover:text-ink">
              Admin
            </Link>
            {activeNav && (
              <>
                <span>/</span>
                <span className="text-body">{activeNav.section}</span>
                <span>/</span>
                <span className="text-ink">{activeNav.item.label}</span>
              </>
            )}
          </div>
        </div>

        {/* Page Content */}
        <main className="flex-1 p-6">{children}</main>
      </div>

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        permissions={user.permissions}
        isConfigured={isConfigured}
      />
    </div>
  )
}
