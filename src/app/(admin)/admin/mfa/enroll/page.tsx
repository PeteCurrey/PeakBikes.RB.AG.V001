'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ShieldCheck, AlertCircle, KeyRound } from 'lucide-react'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'

export default function MfaEnrollPage() {
  const router = useRouter()
  const [factorId, setFactorId] = useState<string | null>(null)
  const [qrSvg, setQrSvg] = useState<string | null>(null)
  const [secret, setSecret] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const startEnroll = async () => {
      const supabase = createSupabaseBrowserClient()
      if (!supabase) {
        setError('Supabase is not configured.')
        setLoading(false)
        return
      }

      const { data: factors } = await supabase.auth.mfa.listFactors()
      const verified = (factors?.totp ?? []).find((f) => f.status === 'verified')
      if (verified) {
        router.replace('/admin/mfa/verify')
        return
      }

      // Clean up any stale unverified factors before enrolling
      for (const f of factors?.totp ?? []) {
        if (f.status !== 'verified') {
          await supabase.auth.mfa.unenroll({ factorId: f.id })
        }
      }

      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Peak Bikes Admin Authenticator',
      })

      if (enrollError || !data) {
        setError(enrollError?.message ?? 'Failed to start TOTP enrollment.')
        setLoading(false)
        return
      }

      setFactorId(data.id)
      setQrSvg(data.totp.qr_code)
      setSecret(data.totp.secret)
      setLoading(false)
    }

    startEnroll()
  }, [router])

  const handleVerify = async (e: React.FormEvent) => {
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
    <div className="admin-light-theme min-h-screen bg-av-canvas flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg bg-av-panel border border-pb-border rounded-lg p-7 shadow-2xl">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded bg-av-accent/15 border border-av-accent/40 flex items-center justify-center text-av-accent">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h1 className="text-lg text-av-ivory">Enroll Multi-Factor Authentication</h1>
            <p className="text-xs text-av-graphite">
              TOTP (aal2) is mandatory for privileged Peak Bikes admin roles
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
          <div className="py-10 text-center text-xs text-av-mist">Generating TOTP secret...</div>
        ) : (
          <form onSubmit={handleVerify} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-av-canvas border border-pb-border rounded p-4">
              {qrSvg && (
                <div className="bg-white p-2.5 rounded w-fit mx-auto">
                  <img src={qrSvg} alt="TOTP QR Code" className="w-36 h-36" />
                </div>
              )}
              <div className="space-y-2 text-xs text-av-mist">
                <p>1. Scan this QR code in 1Password, Google Authenticator, or Authy.</p>
                <p>2. Or enter this manual setup key:</p>
                {secret && (
                  <div className="p-2 rounded bg-av-panel border border-pb-border font-mono text-[11px] text-av-ivory break-all select-all">
                    {secret}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs text-av-mist mb-1.5">
                6-Digit Verification Code
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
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
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="w-full pl-9 pr-3 py-2 rounded bg-av-canvas border border-pb-border text-sm text-av-ivory tracking-[0.25em] focus:outline-none focus:border-av-accent"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting || code.length !== 6}
                  className="px-5 py-2 rounded bg-av-accent text-av-abyss text-sm font-normal hover:bg-pb-orange-bright disabled:opacity-50"
                >
                  {submitting ? 'Verifying...' : 'Verify & Activate'}
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-pb-border text-xs text-av-graphite flex items-center justify-between">
          <span>Lost device? Contact an Owner to reset your MFA factor.</span>
          <Link href="/admin/login" className="text-av-mist hover:text-av-ivory">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  )
}
