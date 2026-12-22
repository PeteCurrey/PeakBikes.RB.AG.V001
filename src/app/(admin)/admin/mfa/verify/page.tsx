'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ShieldCheck, AlertCircle, KeyRound } from 'lucide-react'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'

export default function MfaVerifyPage() {
  const router = useRouter()
  const [factorId, setFactorId] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadFactor = async () => {
      const supabase = createSupabaseBrowserClient()
      if (!supabase) {
        setError('Supabase is not configured.')
        setLoading(false)
        return
      }
      const { data } = await supabase.auth.mfa.listFactors()
      const verified = (data?.totp ?? []).find((f) => f.status === 'verified')
      if (!verified) {
        router.replace('/admin/mfa/enroll')
        return
      }
      setFactorId(verified.id)
      setLoading(false)
    }
    loadFactor()
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!factorId) return
    const supabase = createSupabaseBrowserClient()
    if (!supabase) return

    setSubmitting(true)
    setError(null)

    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code: code.trim(),
    })

    if (verifyError) {
      setSubmitting(false)
      setError(verifyError.message)
      return
    }

    await fetch('/api/admin/mfa/status', { method: 'POST' })
    setSubmitting(false)
    router.push('/admin')
    router.refresh()
  }

  return (
    <div className="admin-light-theme min-h-screen bg-av-canvas flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-av-panel border border-pb-border rounded-lg p-7 shadow-2xl">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded bg-av-accent/15 border border-av-accent/40 flex items-center justify-center text-av-accent">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h1 className="text-lg text-av-ivory">Two-Factor Verification</h1>
            <p className="text-xs text-av-graphite">
              Enter your 6-digit authenticator code to reach aal2
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2">
            <AlertCircle size={14} className="shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="py-6 text-xs text-av-mist">Checking MFA factor...</div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <KeyRound
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-av-graphite"
              />
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full pl-9 pr-3 py-2.5 rounded bg-av-canvas border border-pb-border text-sm text-av-ivory tracking-[0.3em] focus:outline-none focus:border-av-accent"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || code.length !== 6}
              className="w-full py-2.5 rounded bg-av-accent text-av-abyss text-sm font-normal hover:bg-pb-orange-bright disabled:opacity-50"
            >
              {submitting ? 'Verifying...' : 'Verify Session'}
            </button>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-pb-border text-xs text-av-graphite flex items-center justify-between">
          <span>Lost authenticator? Request a reset from an Owner.</span>
          <Link href="/admin/login" className="text-av-mist hover:text-av-ivory">
            Switch Account
          </Link>
        </div>
      </div>
    </div>
  )
}
