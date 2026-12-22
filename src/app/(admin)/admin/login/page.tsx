'use client'

import React, { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Lock, AlertCircle, ArrowRight } from 'lucide-react'
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
} from '@/lib/supabase/browser'

function AdminLoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const configured = isBrowserSupabaseConfigured()
  const urlError = searchParams.get('error')
  const nextPath = searchParams.get('next') || '/admin'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(
    urlError === 'inactive'
      ? 'Your account is not provisioned or is inactive in admin_users.'
      : null
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const supabase = createSupabaseBrowserClient()
    if (!supabase) {
      setError('Supabase is not configured. Add credentials to .env.local first.')
      return
    }

    setLoading(true)
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setLoading(false)

    if (authError) {
      setError(authError.message)
      return
    }

    router.push(nextPath)
    router.refresh()
  }

  return (
    <div className="admin-light-theme min-h-screen bg-av-canvas flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-av-panel border border-pb-border rounded-lg p-7 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded bg-av-accent/15 border border-av-accent/40 flex items-center justify-center text-av-accent">
            <Lock size={17} />
          </div>
          <div>
            <h1 className="text-lg text-av-ivory tracking-tight">Peak Bikes Admin</h1>
            <p className="text-xs text-av-graphite">Authorised staff sign-in</p>
          </div>
        </div>

        {!configured && (
          <div className="mb-5 p-3 rounded bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1.5">
            <div className="font-normal text-amber-100">Supabase Not Yet Configured</div>
            <p>
              Set <code className="px-1 rounded bg-av-abyss">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
              <code className="px-1 rounded bg-av-abyss">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{' '}
              <code className="px-1 rounded bg-av-abyss">.env.local</code> to enable staff sign-in.
            </p>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 text-av-accent hover:underline pt-1"
            >
              <span>Inspect Admin Shell in Setup Mode</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2">
            <AlertCircle size={14} className="shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-av-mist mb-1.5">Staff Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@peakbikes.co.uk"
              className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-sm text-av-ivory placeholder:text-av-graphite focus:outline-none focus:border-av-accent"
            />
          </div>

          <div>
            <label className="block text-xs text-av-mist mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-sm text-av-ivory placeholder:text-av-graphite focus:outline-none focus:border-av-accent"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !configured}
            className="w-full py-2.5 rounded bg-av-accent text-av-abyss text-sm font-normal hover:bg-pb-orange-bright disabled:opacity-50 transition-colors"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-pb-border flex items-center justify-between text-xs text-av-graphite">
          <span>Protected by RBAC & TOTP MFA (aal2)</span>
          <Link href="/" className="text-av-mist hover:text-av-ivory">
            Storefront
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-av-canvas" />}>
      <AdminLoginForm />
    </Suspense>
  )
}
