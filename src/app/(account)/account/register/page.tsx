'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { AlertCircle, ArrowRight, CheckCircle2, UserPlus } from 'lucide-react'
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
} from '@/lib/supabase/browser'

export default function CustomerRegisterPage() {
  const configured = isBrowserSupabaseConfigured()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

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
    const redirectTo = `${window.location.origin}/account/auth/callback?next=/account`
    const { error: signUpError } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
        },
      },
    })
    setLoading(false)

    if (signUpError) {
      setError('Unable to complete registration. Please check your details and try again.')
      return
    }

    setSubmitted(true)
  }

  return (
    <div className="min-h-screen bg-av-canvas flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 text-av-ivory hover:opacity-85 transition-opacity">
            <Image src="/peak-bikes-logo.png" alt="Peak Bikes" width={120} height={32} className="h-8 w-auto object-contain" priority />
          </Link>
          <Link href="/account/login" className="text-xs uppercase tracking-[0.14em] text-av-mist hover:text-av-ivory transition-colors">
            Sign In
          </Link>
        </div>

        <div className="bg-av-panel border border-pb-border rounded-sm p-7 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-sm bg-av-accent/15 border border-av-accent/40 flex items-center justify-center text-av-accent">
              <UserPlus size={18} />
            </div>
            <div>
              <h1 className="text-xl font-light text-av-ivory tracking-tight">Create Rider Account</h1>
              <p className="text-xs text-av-graphite">Track orders, manage addresses and sync past purchases</p>
            </div>
          </div>

          {submitted ? (
            <div className="space-y-4">
              <div className="p-4 rounded-sm bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-start gap-2.5">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-pb-success" />
                <div className="space-y-1">
                  <p className="font-normal text-av-ivory">Check your inbox to verify your email</p>
                  <p>
                    If an account can be created for <span className="text-av-ivory">{email.trim().toLowerCase()}</span>, a verification link has been sent. Once verified, any previous Peak Bikes orders with that email will link automatically.
                  </p>
                </div>
              </div>
              <Link
                href="/account/login"
                className="w-full h-11 rounded-sm border border-pb-border text-xs uppercase tracking-[0.14em] text-av-ivory hover:border-av-accent inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Proceed to Sign In</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <>
              {error && (
                <div role="alert" className="mb-5 p-3 rounded-sm bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2">
                  <AlertCircle size={14} className="shrink-0 mt-0.5 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-first" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">
                      First Name
                    </label>
                    <input
                      id="reg-first"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-last" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">
                      Last Name
                    </label>
                    <input
                      id="reg-last"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rider@example.com"
                    className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory placeholder:text-av-graphite focus:outline-none focus:border-av-accent"
                  />
                </div>

                <div>
                  <label htmlFor="reg-pass" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">
                    Password (min. 8 characters)
                  </label>
                  <input
                    id="reg-pass"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent"
                  />
                </div>

                <div>
                  <label htmlFor="reg-confirm" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    id="reg-confirm"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || !configured}
                  className="w-full h-11 rounded-sm bg-av-accent text-av-canvas text-xs uppercase tracking-[0.14em] font-normal hover:bg-pb-orange-bright transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  <span>{loading ? 'Creating account...' : 'Create Account'}</span>
                  <ArrowRight size={14} />
                </button>
              </form>
            </>
          )}

          <div className="mt-6 pt-5 border-t border-pb-border text-center text-xs text-av-mist">
            Already have an account?{' '}
            <Link href="/account/login" className="text-av-accent hover:underline">
              Sign in here
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
