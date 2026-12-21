import React from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { requireCustomerSession } from '@/lib/customer/auth'
import {
  PRIVATE_CUSTOMER_DOC_BUCKET,
  SIGNED_URL_TTL_SECONDS,
} from '@/lib/storage/customer-documents'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { SupportTicketThread } from '@/components/account/SupportTicketThread'

export const dynamic = 'force-dynamic'

export default async function CustomerSupportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { customer } = await requireCustomerSession()
  const { id } = await params
  const db = createSupabaseServiceClient()
  if (!db) notFound()

  const { data: ticket } = await db
    .from('support_tickets')
    .select(
      `
      id, ticket_number, customer_id, subject, category, status, priority,
      created_at, updated_at, orders(order_number), order_returns(return_number)
    `
    )
    .eq('id', id)
    .eq('customer_id', customer.id)
    .maybeSingle()

  if (!ticket) notFound()

  const { data: messages } = await db
    .from('support_ticket_messages')
    .select('id, sender_type, body, attachment_path, attachment_name, created_at')
    .eq('ticket_id', ticket.id)
    .eq('is_internal_note', false)
    .order('created_at', { ascending: true })

  const hydrated = await Promise.all(
    (messages ?? []).map(async (m: any) => {
      let attachmentSignedUrl: string | null = null
      if (m.attachment_path) {
        const { data: signed } = await db.storage
          .from(PRIVATE_CUSTOMER_DOC_BUCKET)
          .createSignedUrl(m.attachment_path, SIGNED_URL_TTL_SECONDS)
        attachmentSignedUrl = signed?.signedUrl ?? null
      }
      return {
        id: String(m.id),
        senderType: String(m.sender_type),
        body: String(m.body),
        attachmentName: m.attachment_name ?? null,
        attachmentSignedUrl,
        createdAt: String(m.created_at),
      }
    })
  )

  return (
    <div className="space-y-6">
      <div className="border-b border-pb-border pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link href="/account/support" className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] text-av-mist hover:text-av-ivory mb-2">
            <ArrowLeft size={13} />
            <span>Back to Support Centre</span>
          </Link>
          <h1 className="text-2xl font-light text-av-ivory tracking-tight">{ticket.subject}</h1>
          <p className="text-xs text-av-graphite mt-1">
            {ticket.ticket_number} · Opened {new Date(ticket.created_at).toLocaleDateString('en-GB')}
            {(ticket.orders as any)?.order_number ? ` · Order ${(ticket.orders as any).order_number}` : ''}
            {(ticket.order_returns as any)?.return_number ? ` · Return ${(ticket.order_returns as any).return_number}` : ''}
          </p>
        </div>
        <span className="px-3 py-1 rounded-sm bg-av-panel border border-av-accent/40 text-xs uppercase tracking-[0.12em] text-av-accent self-start sm:self-auto">
          {String(ticket.status).replace(/_/g, ' ')}
        </span>
      </div>

      <SupportTicketThread
        ticketId={ticket.id}
        isClosed={ticket.status === 'closed'}
        initialMessages={hydrated}
      />
    </div>
  )
}
