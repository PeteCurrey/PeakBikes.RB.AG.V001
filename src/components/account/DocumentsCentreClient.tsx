'use client'

import React, { useState } from 'react'
import { Download, ExternalLink, FileText, Search } from 'lucide-react'

const DOC_TYPE_LABELS: Record<string, string> = {
  invoice: 'Invoice',
  receipt: 'Payment Receipt',
  credit_note: 'Credit Note',
  refund_confirmation: 'Refund Confirmation',
  return_label: 'Return Documentation',
  warranty_certificate: 'Warranty Certificate',
  ownership_record: 'Bike Ownership Record',
  service_record: 'Service Record',
  other: 'Document',
}

export function DocumentsCentreClient({
  initialDocuments,
  initialProductDocuments,
}: {
  initialDocuments: any[]
  initialProductDocuments: any[]
}) {
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const q = query.trim().toLowerCase()

  const filteredPrivate = initialDocuments.filter((d) => {
    if (category && d.doc_type !== category) return false
    if (!q) return true
    return [d.title, d.file_name, d.doc_type, d.orders?.order_number, d.order_returns?.return_number]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q)
  })

  const filteredProduct = initialProductDocuments.filter((d) => {
    if (category && category !== 'warranty_certificate' && category !== 'other') return false
    if (!q) return true
    return [d.title, d.doc_type, d.products?.name].filter(Boolean).join(' ').toLowerCase().includes(q)
  })

  const handleSignedDownload = async (docId: string) => {
    setError(null)
    setDownloadingId(docId)
    try {
      const res = await fetch(`/api/account/documents/${docId}`)
      const data = await res.json()
      if (!res.ok || !data.signedUrl) {
        setError(data.error || 'Unable to generate download link.')
      } else {
        window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
      }
    } catch {
      setError('Unable to download document.')
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-av-graphite" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by document name or order reference..."
            className="w-full pl-9 pr-3.5 py-2.5 rounded-sm bg-av-panel border border-pb-border text-sm text-av-ivory placeholder:text-av-graphite focus:outline-none focus:border-av-accent"
          />
        </div>
        <select
          aria-label="Filter by document category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3.5 py-2.5 rounded-sm bg-av-panel border border-pb-border text-sm text-av-ivory"
        >
          <option value="">All Categories</option>
          {Object.entries(DOC_TYPE_LABELS).map(([k, label]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </select>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-sm bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
          {error}
        </div>
      )}

      {filteredPrivate.length === 0 && filteredProduct.length === 0 ? (
        <div className="bg-av-panel border border-pb-border rounded-sm p-10 text-center space-y-2">
          <FileText size={22} className="mx-auto text-av-graphite" />
          <h2 className="text-base font-light text-av-ivory">No documents available</h2>
          <p className="text-xs text-av-mist max-w-md mx-auto">
            Order invoices, receipts, refund confirmations, and product warranty manuals associated with your purchases will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPrivate.length > 0 && (
            <section className="bg-av-panel border border-pb-border rounded-sm divide-y divide-pb-border">
              {filteredPrivate.map((doc) => (
                <div key={doc.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm text-av-ivory">{doc.title || doc.file_name}</span>
                      <span className="px-2 py-0.5 rounded-sm bg-av-raised border border-pb-border text-[10px] uppercase tracking-[0.12em] text-av-accent">
                        {DOC_TYPE_LABELS[doc.doc_type] ?? doc.doc_type}
                      </span>
                    </div>
                    <div className="text-xs text-av-graphite">
                      {doc.orders?.order_number ? `Order ${doc.orders.order_number} · ` : ''}
                      {doc.order_returns?.return_number ? `Return ${doc.order_returns.return_number} · ` : ''}
                      {new Date(doc.created_at).toLocaleDateString('en-GB')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSignedDownload(doc.id)}
                    disabled={downloadingId === doc.id}
                    className="h-9 px-4 rounded-sm border border-pb-border text-xs text-av-ivory hover:border-av-accent inline-flex items-center gap-2 self-start sm:self-auto disabled:opacity-50"
                  >
                    <Download size={13} className="text-av-accent" />
                    <span>{downloadingId === doc.id ? 'Preparing...' : 'Download'}</span>
                  </button>
                </div>
              ))}
            </section>
          )}

          {filteredProduct.length > 0 && (
            <section className="bg-av-panel border border-pb-border rounded-sm divide-y divide-pb-border">
              <div className="px-4 py-3 text-[11px] uppercase tracking-[0.14em] text-av-mist">
                Product Manuals & Specifications
              </div>
              {filteredProduct.map((pDoc) => (
                <div key={pDoc.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm text-av-ivory">{pDoc.title}</div>
                    <div className="text-xs text-av-graphite">{pDoc.products?.name}</div>
                  </div>
                  <a
                    href={pDoc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-4 rounded-sm border border-pb-border text-xs text-av-ivory hover:border-av-accent inline-flex items-center gap-2"
                  >
                    <span>Open</span>
                    <ExternalLink size={12} className="text-av-accent" />
                  </a>
                </div>
              ))}
            </section>
          )}
        </div>
      )}
    </div>
  )
}
