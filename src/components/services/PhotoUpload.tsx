'use client'

import React, { useState } from 'react'
import { Camera, X } from 'lucide-react'

export interface UploadedPhoto { path: string; preview: string }

/** Adds photos one at a time and keeps the ones that worked if another fails. */
export function PhotoUpload({ photos, onChange, endpoint = '/api/services/photos', max = 4, label = 'Add photos', video = false }: {
  photos: UploadedPhoto[]; onChange: (photos: UploadedPhoto[]) => void; endpoint?: string; max?: number; label?: string; video?: boolean
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const add = async (files: FileList | null) => {
    setBusy(true)
    setError(null)
    let next = photos
    for (const file of Array.from(files ?? []).slice(0, max - photos.length)) {
      const body = new FormData()
      body.set('photo', file)
      try {
        const res = await fetch(endpoint, { method: 'POST', body })
        const data = await res.json()
        if (!res.ok) { setError(data.error ?? 'We could not add that photo.'); continue }
        next = [...next, { path: data.path, preview: URL.createObjectURL(file) }]
        onChange(next)
      } catch {
        setError('We could not add that photo. Check your connection and try again.')
      }
    }
    setBusy(false)
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {photos.map((photo, i) => (
          <div key={photo.path} className="relative h-20 w-20 overflow-hidden rounded border border-line">
            {/\.(mp4|mov|webm)$/.test(photo.path)
              ? <video src={photo.preview} muted preload="metadata" aria-label={`Your video ${i + 1}`} className="h-full w-full object-cover" />
              : <img src={photo.preview} alt={`Your photo ${i + 1}`} className="h-full w-full object-cover" />}
            <button type="button" onClick={() => onChange(photos.filter((item) => item !== photo))} aria-label={`Remove photo ${i + 1}`}
              className="absolute right-0 top-0 grid h-11 w-11 place-items-start justify-items-end p-1">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-white"><X className="h-4 w-4" aria-hidden="true" /></span>
            </button>
          </div>
        ))}
        {photos.length < max && (
          <label className="btn btn-secondary h-20 cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand">
            <Camera className="h-5 w-5" aria-hidden="true" />{busy ? 'Adding…' : label}
            <input type="file" accept={`image/jpeg,image/png,image/webp${video ? ',video/mp4,video/quicktime,video/webm' : ''}`} multiple className="sr-only" disabled={busy}
              onChange={(e) => { void add(e.target.files); e.target.value = '' }} />
          </label>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
    </div>
  )
}
