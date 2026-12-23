'use client'

import React, { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { AlertCircle, ArrowRight, Bike, Lock } from 'lucide-react'
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
  type BrowserSupabaseConfig,
} from '@/lib/supabase/browser'

function CustomerLoginForm({
  supabaseConfig,
}: {
  supabaseConfig?: BrowserSupabaseConfig | null
}) {
  const searchParams = useSearchParams()
  const configured = isBrowserSupabaseConfigured(supabaseConfig)
  const urlError = searchParams.get('error')
  const rawNext = searchParams.get('next') || '/account'
  const nextPath = rawNext.startsWith('/account') ? rawNext : '/account'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(() => {
    if (urlError === 'verify_email') {
      return 'Please verify your email address via the link sent to your inbox before accessing your account.'
    }
    if (urlError === 'conflict') {
      return 'We could not automatically link your customer profile. Please contact Peak Bikes support for assistance.'
    }
    if (urlError === 'auth_callback_failed') {
      return 'Your verification link has expired or is invalid. Please sign in or request a new link.'
    }
    return null
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const supabase = createSupabaseBrowserClient(supabaseConfig)
    if (!supabase) {
      setError('Authentication service is not configured.')
      return
    }

    setLoading(true)
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    setLoading(false)

    if (authError) {
      setError('Invalid email or password. Please check your credentials and try again.')
      return
    }

    window.location.assign(nextPath)
  }

  return (
    <main className="min-h-screen bg-page flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 text-ink hover:opacity-85 transition-opacity">
            <Image src="/peak-bikes-logo.png" alt="Peak Bikes" width={120} height={32} className="h-8 w-auto object-contain brightness-0" priority />
          </Link>
          <Link href="/" className="text-sm text-body hover:text-ink transition-colors">
            Return to Store
          </Link>
        </div>

        <div className="bg-surface border border-line rounded-sm p-7 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-sm bg-brand/15 border border-brand/40 flex items-center justify-center text-brand">
              <Bike size={18} />
            </div>
            <div>
              <h1 className="text-xl font-normal text-ink tracking-tight">Rider Account Sign In</h1>
              <p className="text-sm text-muted">Access your orders, delivery tracking and profile</p>
            </div>
          </div>

          {!configured && (
            <div className="mb-5 p-3 rounded-sm bg-amber-500/10 border border-amber-500/30 text-sm text-amber-800">
              Supabase credentials are not configured in this environment. Ensure{' '}
              <code className="px-1 rounded bg-surface">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
              <code className="px-1 rounded bg-surface">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> are set.
            </div>
          )}

          {error && (
            <div role="alert" className="mb-5 p-3 rounded-sm bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700 flex items-start gap-2">
              <AlertCircle size={14} className="shrink-0 mt-0.5 text-rose-700" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm text-body mb-1.5">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rider@example.com"
                className="w-full px-3.5 py-2.5 rounded-sm bg-page border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="block text-sm text-body">
                  Password
                </label>
                <Link href="/account/forgot-password" className="text-sm text-brand underline underline-offset-4">
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-sm bg-page border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !configured}
              className="w-full h-11 rounded-sm bg-brand text-white text-sm font-normal hover:bg-brand-dark transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              <Lock size={14} />
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight size={14} />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-line text-center text-sm text-body">
            New to Peak Bikes?{' '}
            <Link href="/account/register" className="text-brand underline underline-offset-4">
              Create your rider account
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}

export function CustomerLoginClient({
  supabaseConfig,
}: {
  supabaseConfig?: BrowserSupabaseConfig | null
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-page" />}>
      <CustomerLoginForm supabaseConfig={supabaseConfig} />
    </Suspense>
  )
}
