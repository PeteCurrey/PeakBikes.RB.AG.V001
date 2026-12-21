'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    const supabase = createSupabaseBrowserClient()
    if (!supabase) {
      setError('Authentication service is not configured.')
      return
    }

    setLoading(true)
    const { error: updateErr } = await supabase.auth.updateUser({ password })
    setLoading(false)

    if (updateErr) {
      setError(updateErr.message)
      return
    }

    setDone(true)
    setTimeout(() => {
      router.push('/account')
      router.refresh()
    }, 1200)
  }

  return (
    <div className="min-h-screen bg-av-canvas flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto">
        <div className="bg-av-panel border border-pb-border rounded-sm p-7 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-sm bg-av-accent/15 border border-av-accent/40 flex items-center justify-center text-av-accent">
              <KeyRound size={18} />
            </div>
            <div>
              <h1 className="text-xl font-light text-av-ivory tracking-tight">Set New Password</h1>
              <p className="text-xs text-av-graphite">Choose a strong password for your Peak Bikes account</p>
            </div>
          </div>

          {done ? (
            <div className="p-4 rounded-sm bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2.5">
              <CheckCircle2 size={16} className="text-pb-success" />
              <span>Password updated. Redirecting to your account...</span>
            </div>
          ) : (
            <>
              {error && (
                <div role="alert" className="mb-4 p-3 rounded-sm bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2">
                  <AlertCircle size={14} className="shrink-0 mt-0.5 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reset-pass" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">
                    New Password (min. 8 characters)
                  </label>
                  <input
                    id="reset-pass"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent"
                  />
                </div>

                <div>
                  <label htmlFor="reset-confirm" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    id="reset-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-sm bg-av-accent text-av-canvas text-xs uppercase tracking-[0.14em] font-normal hover:bg-pb-orange-bright transition-colors disabled:opacity-50"
                >
                  {loading ? 'Updating...' : 'Update Password'}
                </button>
              </form>

              <div className="mt-5 text-center">
                <Link href="/account/login" className="text-xs text-av-mist hover:text-av-ivory">
                  Return to Sign In
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
