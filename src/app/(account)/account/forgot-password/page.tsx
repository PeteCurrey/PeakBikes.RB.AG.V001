'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react'
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
} from '@/lib/supabase/browser'

export default function ForgotPasswordPage() {
  const configured = isBrowserSupabaseConfigured()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const supabase = createSupabaseBrowserClient()
    if (!supabase) return

    setLoading(true)
    const redirectTo = `${window.location.origin}/account/auth/callback?next=/account/reset-password`
    // Always show generic confirmation to prevent email enumeration
    await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo,
    })
    setLoading(false)
    setSent(true)
  }

  return (
    <div className="min-h-screen bg-page flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto">
        <div className="bg-surface border border-line rounded-sm p-7 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-sm bg-brand/15 border border-brand/40 flex items-center justify-center text-brand">
              <Mail size={18} />
            </div>
            <div>
              <h1 className="text-xl font-normal text-ink tracking-tight">Recover Password</h1>
              <p className="text-sm text-muted">We will send a secure reset link to your email</p>
            </div>
          </div>

          {sent ? (
            <div className="space-y-4">
              <div className="p-4 rounded-sm bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-700 flex items-start gap-2.5">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-success" />
                <span>
                  If an account exists for that email address, password recovery instructions have been sent.
                </span>
              </div>
              <Link
                href="/account/login"
                className="inline-flex items-center gap-2 text-sm text-brand hover:underline"
              >
                <ArrowLeft size={13} />
                <span>Back to Sign In</span>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-sm text-body mb-1.5">
                  Email Address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rider@example.com"
                  className="w-full px-3.5 py-2.5 rounded-sm bg-page border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !configured}
                className="w-full h-11 rounded-sm bg-brand text-white text-sm font-normal hover:bg-brand-dark transition-colors disabled:opacity-50"
              >
                {loading ? 'Sending...' : 'Send Recovery Link'}
              </button>

              <div className="pt-2">
                <Link
                  href="/account/login"
                  className="inline-flex items-center gap-2 text-sm text-body hover:text-ink"
                >
                  <ArrowLeft size={13} />
                  <span>Back to Sign In</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
