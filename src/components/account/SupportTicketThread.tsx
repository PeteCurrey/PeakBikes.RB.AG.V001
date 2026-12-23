'use client'

import React, { useState } from 'react'
import { AlertCircle, Paperclip, Send } from 'lucide-react'

export function SupportTicketThread({
  ticketId,
  isClosed,
  initialMessages,
}: {
  ticketId: string
  isClosed: boolean
  initialMessages: {
    id: string
    senderType: string
    body: string
    attachmentName: string | null
    attachmentSignedUrl: string | null
    createdAt: string
  }[]
}) {
  const [messages, setMessages] = useState(initialMessages)
  const [body, setBody] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!body.trim()) return

    setSending(true)
    const fd = new FormData()
    fd.append('body', body)
    if (attachment) fd.append('attachment', attachment)

    const res = await fetch(`/api/account/support/${ticketId}`, { method: 'POST', body: fd })
    const data = await res.json()
    setSending(false)

    if (!res.ok) {
      setError(data.error || 'Failed to send reply.')
      return
    }

    setMessages((prev) => [
      ...prev,
      {
        id: data.message.id,
        senderType: 'customer',
        body: data.message.body,
        attachmentName: data.message.attachment_name ?? null,
        attachmentSignedUrl: null,
        createdAt: data.message.created_at,
      },
    ])
    setBody('')
    setAttachment(null)
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`p-4 rounded-sm border text-sm ${
              m.senderType === 'staff'
                ? 'bg-surface border-brand/40 text-ink'
                : 'bg-page border-line text-body'
            }`}
          >
            <div className="flex items-center justify-between text-sm text-muted mb-2">
              <span className={m.senderType === 'staff' ? 'text-brand' : 'text-body'}>
                {m.senderType === 'staff' ? 'Peak Bikes Support' : 'You'}
              </span>
              <span>{new Date(m.createdAt).toLocaleString('en-GB')}</span>
            </div>
            <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
            {m.attachmentName && (
              <div className="mt-3 pt-2 border-t border-line text-sm">
                {m.attachmentSignedUrl ? (
                  <a
                    href={m.attachmentSignedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-brand hover:underline"
                  >
                    <Paperclip size={12} />
                    <span>{m.attachmentName}</span>
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-body">
                    <Paperclip size={12} />
                    <span>{m.attachmentName}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {!isClosed ? (
        <form onSubmit={handleReply} className="bg-surface border border-line rounded-sm p-5 space-y-3">
          {error && (
            <div role="alert" className="p-3 rounded-sm bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700 flex items-center gap-2">
              <AlertCircle size={14} />
              <span>{error}</span>
            </div>
          )}
          <label htmlFor="reply-body" className="block text-sm text-body">
            Reply to Ticket
          </label>
          <textarea
            id="reply-body"
            rows={3}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your reply..."
            className="w-full px-3.5 py-2.5 rounded-sm bg-page border border-line text-sm text-ink"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="file"
              accept="application/pdf,image/png,image/jpeg"
              onChange={(e) => setAttachment(e.target.files?.[0] ?? null)}
              className="text-sm text-body file:mr-3 file:py-1.5 file:px-3 file:rounded-sm file:border file:border-line file:bg-page file:text-ink"
            />
            <button
              type="submit"
              disabled={sending}
              className="btn btn-primary"
            >
              <Send size={13} />
              <span>{sending ? 'Sending...' : 'Send Reply'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="p-4 rounded-sm bg-surface border border-line text-sm text-muted">
          This ticket is closed. Open a new support request if you need further assistance.
        </div>
      )}
    </div>
  )
}
