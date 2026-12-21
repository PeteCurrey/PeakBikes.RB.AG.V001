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
    <div className="min-h-screen bg-av-canvas flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto">
        <div className="bg-av-panel border border-pb-border rounded-sm p-7 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-sm bg-av-accent/15 border border-av-accent/40 flex items-center justify-center text-av-accent">
              <Mail size={18} />
            </div>
            <div>
              <h1 className="text-xl font-light text-av-ivory tracking-tight">Recover Password</h1>
              <p className="text-xs text-av-graphite">We will send a secure reset link to your email</p>
            </div>
          </div>

          {sent ? (
            <div className="space-y-4">
              <div className="p-4 rounded-sm bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-start gap-2.5">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-pb-success" />
                <span>
                  If an account exists for that email address, password recovery instructions have been sent.
                </span>
              </div>
              <Link
                href="/account/login"
                className="inline-flex items-center gap-2 text-xs text-av-accent hover:underline"
              >
                <ArrowLeft size={13} />
                <span>Back to Sign In</span>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">
                  Email Address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rider@example.com"
                  className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory placeholder:text-av-graphite focus:outline-none focus:border-av-accent"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !configured}
                className="w-full h-11 rounded-sm bg-av-accent text-av-canvas text-xs uppercase tracking-[0.14em] font-normal hover:bg-pb-orange-bright transition-colors disabled:opacity-50"
              >
                {loading ? 'Sending...' : 'Send Recovery Link'}
              </button>

              <div className="pt-2">
                <Link
                  href="/account/login"
                  className="inline-flex items-center gap-2 text-xs text-av-mist hover:text-av-ivory"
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
