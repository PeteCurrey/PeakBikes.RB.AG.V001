'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { X, ArrowRight, Eye, EyeOff, AlertCircle } from 'lucide-react'
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
  type BrowserSupabaseConfig,
} from '@/lib/supabase/browser'

export type LoginGroup = 'RIDER' | 'SUPPLIER' | 'STAFF'

interface LoginAuthModalProps {
  group: LoginGroup | null
  onClose: () => void
  initialError?: string | null
  redirectParam?: string
  supabaseConfig?: BrowserSupabaseConfig | null
}

const GROUP_META: Record<
  LoginGroup,
  {
    label: string
    eyebrow: string
    placeholder: string
    accentColor: string
    defaultDestination: string
    forgotHref: string
    registerHref?: string
    hint: string
  }
> = {
  RIDER: {
    label: 'Rider / Customer',
    eyebrow: 'RIDER ACCOUNT',
    placeholder: 'rider@example.com',
    accentColor: 'text-[#739376]',
    defaultDestination: '/account',
    forgotHref: '/account/forgot-password',
    registerHref: '/account/register',
    hint: 'Access your orders, delivery tracking, saved bikes and profile.',
  },
  SUPPLIER: {
    label: 'Trade & Supplier',
    eyebrow: 'SUPPLIER PORTAL',
    placeholder: 'orders@partner-brand.co.uk',
    accentColor: 'text-[#A9B2C3]',
    defaultDestination: '/admin/purchase-orders',
    forgotHref: '/account/forgot-password',
    hint: 'Manage purchase orders, stock allocations and supplier feeds.',
  },
  STAFF: {
    label: 'Peak Bikes Staff',
    eyebrow: 'STORE & ADMIN',
    placeholder: 'name@peakbikes.co.uk',
    accentColor: 'text-[#739376]',
    defaultDestination: '/admin',
    forgotHref: '/account/forgot-password',
    hint: 'Access catalogue, inventory, fulfilment, CRM and store operations (MFA aal2 enforced for privileged roles).',
  },
}

const URL_ERROR_MESSAGES: Record<string, string> = {
  verify_email: 'Please verify your email address via the link sent to your inbox before signing in.',
  conflict: 'We could not automatically link your customer profile. Please contact Peak Bikes support.',
  auth_callback_failed: 'Your verification link has expired or is invalid. Please sign in again.',
  inactive: 'Your account is not provisioned or is currently inactive.',
}

export function LoginAuthModal(props: LoginAuthModalProps) {
  if (!props.group) return null
  // Keyed so the form starts clean for each sign-in group or new error
  return (
    <LoginAuthDialog key={`${props.group}:${props.initialError ?? ''}`} {...props} group={props.group} />
  )
}

function LoginAuthDialog({
  group,
  onClose,
  initialError,
  redirectParam,
  supabaseConfig,
}: LoginAuthModalProps & { group: NonNullable<LoginAuthModalProps['group']> }) {
  const router = useRouter()
  const configured = isBrowserSupabaseConfigured(supabaseConfig)
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(
    initialError ? (URL_ERROR_MESSAGES[initialError] ?? null) : null
  )
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 100)
    return () => clearTimeout(focusTimer)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const meta = GROUP_META[group]

  const destination =
    redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
      ? redirectParam
      : meta.defaultDestination

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const supabase = createSupabaseBrowserClient(supabaseConfig)
    if (!supabase) {
      setError('Authentication service is not configured in this environment.')
      return
    }

    setSubmitting(true)
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    setSubmitting(false)

    if (authError) {
      setError('Invalid email or password. Please check your credentials and try again.')
      return
    }

    router.push(destination)
    router.refresh()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${meta.label} sign in`}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#060A14]/85 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-[420px] overflow-hidden rounded-[4px] border border-white/15 bg-[#111A2E] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-7 pt-7 pb-5">
          <div>
            <span className={`mb-2 block text-[10px] uppercase tracking-[0.2em] ${meta.accentColor}`}>
              {meta.eyebrow}
            </span>
            <h2 className="text-2xl font-extralight tracking-tight text-[#F2EEE6]">
              Sign in as {meta.label}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in"
            className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-white/15 text-[#A9B2C3] transition-colors hover:border-[#739376] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 px-7 py-6">
          {!configured && (
            <div className="rounded-[2px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              Supabase credentials are not configured in this environment.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[2px] border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="gateway-email"
              className="mb-1.5 block text-[10.5px] uppercase tracking-[0.14em] text-[#A9B2C3]"
            >
              Email Address
            </label>
            <input
              ref={inputRef}
              id="gateway-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={meta.placeholder}
              className="w-full rounded-[2px] border border-white/15 bg-[#0A1020] px-3.5 py-2.5 text-sm text-[#F2EEE6] placeholder:text-[#7C869A]/60 transition-colors focus:border-[#739376] focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="gateway-password"
                className="block text-[10.5px] uppercase tracking-[0.14em] text-[#A9B2C3]"
              >
                Password
              </label>
              <Link href={meta.forgotHref} className="text-[11px] text-[#739376] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="gateway-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-[2px] border border-white/15 bg-[#0A1020] px-3.5 py-2.5 pr-10 text-sm text-[#F2EEE6] placeholder:text-[#7C869A]/60 transition-colors focus:border-[#739376] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7C869A] transition-colors hover:text-[#F2EEE6]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !configured}
            className="flex w-full items-center justify-center gap-2 rounded-[2px] bg-[#739376] py-2.5 text-sm font-normal text-[#060A14] transition-colors hover:bg-[#87A88A] disabled:opacity-60"
          >
            <span>{submitting ? 'Signing in...' : `Continue as ${meta.label}`}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="text-center text-[11px] leading-relaxed text-[#7C869A]">{meta.hint}</p>

          {meta.registerHref && (
            <div className="border-t border-white/10 pt-4 text-center text-xs text-[#A9B2C3]">
              New to Peak Bikes?{' '}
              <Link href={meta.registerHref} className="text-[#739376] hover:underline">
                Create a Rider account
              </Link>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
