'use client'

import React, { useState } from 'react'
import { Download } from 'lucide-react'

export function InvoiceDownloadButton({
  documentId,
  fileName,
}: {
  documentId: string
  fileName: string
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDownload = async () => {
    setError(null)
    setLoading(true)
    try {
      const res = await fetch(`/api/account/documents/${documentId}`)
      const data = await res.json()
      if (!res.ok || !data.signedUrl) {
        setError(data.error || 'Unable to download document.')
      } else {
        window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
      }
    } catch {
      setError('Unable to download document.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={handleDownload}
        disabled={loading}
        className="h-9 px-3.5 rounded-sm border border-pb-border bg-av-canvas text-xs text-av-ivory hover:border-av-accent inline-flex items-center gap-2 transition-colors disabled:opacity-50"
      >
        <Download size={13} className="text-av-accent" />
        <span>{loading ? 'Preparing link...' : fileName}</span>
      </button>
      {error && <p className="text-[11px] text-rose-300">{error}</p>}
    </div>
  )
}
