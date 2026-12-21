'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, Camera, CheckCircle2, KeyRound, Mail, MapPin, Shield, Trash2, User } from 'lucide-react'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'
import type { CustomerProfile } from '@/lib/customer/auth'

const CONSENT_LABELS: Record<string, { title: string; desc: string }> = {
  marketing_email: {
    title: 'Marketing Emails',
    desc: 'New bike launches, seasonal offers, and Peak Bikes editorial updates.',
  },
  service_reminders: {
    title: 'Workshop & Service Reminders',
    desc: 'Helpful maintenance reminders for your bikes and components.',
  },
  sms_alerts: {
    title: 'SMS Delivery Alerts',
    desc: 'Order dispatch and courier delivery notifications via SMS.',
  },
  analytics: {
    title: 'Personalised Experience',
    desc: 'Allow Peak Bikes to tailor product recommendations to your riding discipline.',
  },
}

export function ProfileManager({
  initialProfile,
  initialConsents,
  initialPrivacyRequests,
}: {
  initialProfile: CustomerProfile
  initialConsents: Record<string, string>
  initialPrivacyRequests: any[]
}) {
  const router = useRouter()
  const [hasAvatar, setHasAvatar] = useState(Boolean(initialProfile.hasAvatar))
  const [avatarBust, setAvatarBust] = useState(0)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [avatarMsg, setAvatarMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const [firstName, setFirstName] = useState(initialProfile.firstName ?? '')
  const [lastName, setLastName] = useState(initialProfile.lastName ?? '')
  const [phone, setPhone] = useState(initialProfile.phone ?? '')
  const [preferredUnits, setPreferredUnits] = useState<'metric' | 'imperial'>(
    initialProfile.preferredUnits
  )
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const [newEmail, setNewEmail] = useState('')
  const [emailSaving, setEmailSaving] = useState(false)
  const [emailMsg, setEmailMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const [newPassword, setNewPassword] = useState('')
  const [pwSaving, setPwSaving] = useState(false)
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const [consents, setConsents] = useState<Record<string, string>>(initialConsents)
  const [privacyRequests, setPrivacyRequests] = useState<any[]>(initialPrivacyRequests)
  const [privacyMsg, setPrivacyMsg] = useState<string | null>(null)

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarMsg(null)
    setAvatarBusy(true)
    const fd = new FormData()
    fd.append('avatar', file)
    const res = await fetch('/api/account/avatar', { method: 'POST', body: fd })
    const data = await res.json()
    setAvatarBusy(false)
    if (res.ok && data.ok) {
      setHasAvatar(true)
      setAvatarBust(Date.now())
      setAvatarMsg({ ok: true, text: 'Profile avatar updated.' })
      router.refresh()
    } else {
      setAvatarMsg({ ok: false, text: data.error || 'Could not upload avatar.' })
    }
  }

  const handleRemoveAvatar = async () => {
    setAvatarMsg(null)
    setAvatarBusy(true)
    const res = await fetch('/api/account/avatar', { method: 'DELETE' })
    setAvatarBusy(false)
    if (res.ok) {
      setHasAvatar(false)
      setAvatarMsg({ ok: true, text: 'Profile avatar removed.' })
      router.refresh()
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileMsg(null)
    setProfileSaving(true)
    const res = await fetch('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ firstName, lastName, phone, preferredUnits }),
    })
    const data = await res.json()
    setProfileSaving(false)
    setProfileMsg(
      res.ok
        ? { ok: true, text: 'Profile details updated.' }
        : { ok: false, text: data.error || 'Failed to update profile.' }
    )
  }

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setEmailMsg(null)
    setEmailSaving(true)
    const res = await fetch('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'change_email', newEmail }),
    })
    const data = await res.json()
    setEmailSaving(false)
    setEmailMsg(
      res.ok
        ? { ok: true, text: data.message || 'Verification email sent.' }
        : { ok: false, text: data.error || 'Unable to initiate email change.' }
    )
    if (res.ok) setNewEmail('')
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwMsg(null)
    if (newPassword.length < 8) {
      setPwMsg({ ok: false, text: 'Password must be at least 8 characters.' })
      return
    }
    const supabase = createSupabaseBrowserClient()
    if (!supabase) return
    setPwSaving(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setPwSaving(false)
    if (error) {
      setPwMsg({ ok: false, text: error.message })
    } else {
      setPwMsg({ ok: true, text: 'Password updated successfully.' })
      setNewPassword('')
    }
  }

  const handleToggleConsent = async (purpose: string) => {
    const nextStatus = consents[purpose] === 'granted' ? 'withdrawn' : 'granted'
    setConsents((prev) => ({ ...prev, [purpose]: nextStatus }))
    await fetch('/api/account/consents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ purpose, status: nextStatus }),
    })
  }

  const handlePrivacyRequest = async (requestType: 'access_export' | 'erasure') => {
    setPrivacyMsg(null)
    const res = await fetch('/api/account/privacy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestType }),
    })
    const data = await res.json()
    if (res.ok && data.request) {
      setPrivacyRequests((prev) => [data.request, ...prev])
      setPrivacyMsg('Your privacy request has been logged and will be processed by our team.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Avatar & Quick Address Link */}
      <div className="bg-av-panel border border-pb-border rounded-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-sm bg-av-obsidian border border-av-accent/40 flex items-center justify-center overflow-hidden text-av-accent text-lg font-medium shrink-0">
            {hasAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/account/avatar?t=${avatarBust}`}
                alt="Profile avatar"
                className="w-full h-full object-cover"
              />
            ) : (
              <span>
                {[firstName?.[0], lastName?.[0]].filter(Boolean).join('').toUpperCase() || 'PB'}
              </span>
            )}
          </div>
          <div className="space-y-1.5">
            <div className="text-xs uppercase tracking-[0.14em] text-av-ivory">Profile Avatar</div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-pb-border text-xs text-av-ivory hover:border-av-accent cursor-pointer">
                <Camera size={13} />
                <span>{avatarBusy ? 'Uploading...' : hasAvatar ? 'Change Avatar' : 'Upload Avatar'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleUploadAvatar}
                  disabled={avatarBusy}
                  className="sr-only"
                />
              </label>
              {hasAvatar && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  disabled={avatarBusy}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-pb-border text-xs text-av-mist hover:text-rose-300"
                >
                  <Trash2 size={12} />
                  <span>Remove</span>
                </button>
              )}
            </div>
            {avatarMsg && (
              <p className={`text-xs ${avatarMsg.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                {avatarMsg.text}
              </p>
            )}
          </div>
        </div>
        <Link
          href="/account/addresses"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm border border-pb-border text-xs uppercase tracking-[0.12em] text-av-ivory hover:border-av-accent transition-colors"
        >
          <MapPin size={14} className="text-av-accent" />
          <span>Manage Shipping &amp; Billing Addresses</span>
        </Link>
      </div>

      {/* Personal Details */}
      <form onSubmit={handleSaveProfile} className="bg-av-panel border border-pb-border rounded-sm p-6 space-y-4">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-av-ivory pb-2 border-b border-pb-border">
          <User size={15} className="text-av-accent" />
          <h2>Personal Information</h2>
        </div>

        {profileMsg && (
          <div className={`p-3 rounded-sm border text-xs flex items-center gap-2 ${profileMsg.ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' : 'bg-rose-500/10 border-rose-500/30 text-rose-200'}`}>
            {profileMsg.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
            <span>{profileMsg.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-first" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">First Name</label>
            <input id="prof-first" type="text" required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent" />
          </div>
          <div>
            <label htmlFor="prof-last" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Last Name</label>
            <input id="prof-last" type="text" required value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent" />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Contact Phone</label>
            <input id="prof-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+44 7700 900000" className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent" />
          </div>
          <div>
            <label htmlFor="prof-units" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Measurement Units</label>
            <select id="prof-units" value={preferredUnits} onChange={(e) => setPreferredUnits(e.target.value as 'metric' | 'imperial')} className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent">
              <option value="metric">Metric (mm / kg / km)</option>
              <option value="imperial">Imperial (in / lbs / mi)</option>
            </select>
          </div>
        </div>

        <button type="submit" disabled={profileSaving} className="h-10 px-5 rounded-sm bg-av-accent text-av-canvas text-xs uppercase tracking-[0.12em] hover:bg-pb-orange-bright transition-colors disabled:opacity-50">
          {profileSaving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      {/* Email & Password Security */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleChangeEmail} className="bg-av-panel border border-pb-border rounded-sm p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-av-ivory pb-2 border-b border-pb-border">
            <Mail size={15} className="text-av-accent" />
            <h2>Email Address</h2>
          </div>
          <p className="text-xs text-av-mist">Current verified email: <span className="text-av-ivory">{initialProfile.email}</span></p>
          {emailMsg && (
            <div className={`p-3 rounded-sm border text-xs ${emailMsg.ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' : 'bg-rose-500/10 border-rose-500/30 text-rose-200'}`}>
              {emailMsg.text}
            </div>
          )}
          <div>
            <label htmlFor="new-email" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">New Email Address</label>
            <input id="new-email" type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="new-email@example.com" className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent" />
          </div>
          <button type="submit" disabled={emailSaving} className="h-9 px-4 rounded-sm border border-av-accent/60 text-xs uppercase tracking-[0.12em] text-av-ivory hover:bg-av-accent hover:text-av-canvas transition-colors">
            {emailSaving ? 'Sending...' : 'Request Email Change'}
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="bg-av-panel border border-pb-border rounded-sm p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-av-ivory pb-2 border-b border-pb-border">
            <KeyRound size={15} className="text-av-accent" />
            <h2>Password</h2>
          </div>
          {pwMsg && (
            <div className={`p-3 rounded-sm border text-xs ${pwMsg.ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' : 'bg-rose-500/10 border-rose-500/30 text-rose-200'}`}>
              {pwMsg.text}
            </div>
          )}
          <div>
            <label htmlFor="new-pw" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">New Password (min. 8 characters)</label>
            <input id="new-pw" type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent" />
          </div>
          <button type="submit" disabled={pwSaving} className="h-9 px-4 rounded-sm border border-av-accent/60 text-xs uppercase tracking-[0.12em] text-av-ivory hover:bg-av-accent hover:text-av-canvas transition-colors">
            {pwSaving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* Consents & UK GDPR Privacy */}
      <section className="bg-av-panel border border-pb-border rounded-sm p-6 space-y-5">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-av-ivory pb-2 border-b border-pb-border">
          <Shield size={15} className="text-av-accent" />
          <h2>Communication Preferences & Privacy</h2>
        </div>

        <div className="divide-y divide-pb-border">
          {Object.entries(CONSENT_LABELS).map(([purpose, meta]) => {
            const granted = consents[purpose] === 'granted'
            return (
              <div key={purpose} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm text-av-ivory">{meta.title}</div>
                  <div className="text-xs text-av-graphite">{meta.desc}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={granted}
                  onClick={() => handleToggleConsent(purpose)}
                  className={`h-8 px-3.5 rounded-sm border text-xs uppercase tracking-[0.12em] transition-colors shrink-0 ${
                    granted
                      ? 'bg-av-accent/15 border-av-accent text-av-ivory'
                      : 'bg-av-canvas border-pb-border text-av-graphite hover:text-av-mist'
                  }`}
                >
                  {granted ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            )
          })}
        </div>

        <div className="pt-4 border-t border-pb-border space-y-3">
          <div className="text-xs uppercase tracking-[0.12em] text-av-mist">UK GDPR Data Rights</div>
          {privacyMsg && <p className="text-xs text-pb-success">{privacyMsg}</p>}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handlePrivacyRequest('access_export')}
              className="h-9 px-4 rounded-sm border border-pb-border text-xs text-av-ivory hover:border-av-accent transition-colors"
            >
              Request Data Export
            </button>
            <button
              type="button"
              onClick={() => handlePrivacyRequest('erasure')}
              className="h-9 px-4 rounded-sm border border-rose-500/40 text-xs text-rose-200 hover:bg-rose-500/10 transition-colors"
            >
              Request Account Erasure
            </button>
          </div>
          {privacyRequests.length > 0 && (
            <div className="text-xs text-av-graphite pt-2 space-y-1">
              {privacyRequests.slice(0, 3).map((r) => (
                <div key={r.id}>
                  {r.request_type === 'access_export' ? 'Data Export' : 'Account Erasure'} · Status:{' '}
                  <span className="uppercase text-av-mist">{r.status}</span> ·{' '}
                  {new Date(r.requested_at).toLocaleDateString('en-GB')}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
