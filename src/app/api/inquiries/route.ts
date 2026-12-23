import { NextResponse } from 'next/server'
import { getClientIp, isRateLimited } from '@/lib/rate-limit'
import { emailEnquiry } from '@/lib/email/events'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { ENQUIRY_TYPES } from '@/lib/admin/crm'

const DUPLICATE_WINDOW_MS = 5 * 60 * 1000
export async function POST(req: Request) {
  const ip = getClientIp(req)

  const supabase = createSupabaseServiceClient()
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: 'Enquiry service is temporarily unavailable.' },
      { status: 503 }
    )
  }

  if (await isRateLimited(supabase, 'enquiry', ip, 5, 600)) {
    return NextResponse.json(
      { ok: false, error: 'Too many enquiries submitted. Please try again later.' },
      { status: 429 }
    )
  }

  let body: {
    name?: string
    email?: string
    subject?: string
    message?: string
    website_hp?: string
    source?: string
    sourceBrand?: string
    project?: string
    sourcePage?: string
    enquiryType?: string
    marketingConsent?: boolean
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 })
  }

  // Honeypot spam protection: silently accept bots without writing to DB
  if (body.website_hp && body.website_hp.trim().length > 0) {
    return NextResponse.json({ ok: true })
  }

  const name = body.name?.trim()
  const email = body.email?.trim()
  const message = body.message?.trim()

  if (!name || !email || !message) {
    return NextResponse.json(
      { ok: false, error: 'Name, email, and message are required.' },
      { status: 400 }
    )
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { ok: false, error: 'Please provide a valid email address.' },
      { status: 400 }
    )
  }

  const normalizedEmail = email.toLowerCase()
  const subject = body.subject?.trim() || 'Website Inquiry'
  const rawSource = body.source?.trim().replace(/[^a-z0-9_-]/gi, '').slice(0, 64)
  const source = rawSource || 'contact_form'
  const validEnquiryType = ENQUIRY_TYPES.includes(body.enquiryType as (typeof ENQUIRY_TYPES)[number])
    ? (body.enquiryType as (typeof ENQUIRY_TYPES)[number])
    : 'general'

  // Deduplicate identical email + subject submissions within 5 minutes
  const cutoffIso = new Date(Date.now() - DUPLICATE_WINDOW_MS).toISOString()
  const { data: recentDuplicate } = await supabase
    .from('inquiries')
    .select('id')
    .eq('email', normalizedEmail)
    .eq('subject', subject)
    .gte('created_at', cutoffIso)
    .limit(1)
    .maybeSingle()

  if (recentDuplicate?.id) {
    return NextResponse.json({
      ok: true,
      deduplicated: true,
      inquiryId: recentDuplicate.id,
    })
  }

  const metadataSuffix =
    body.sourceBrand || body.project || body.sourcePage
      ? `\n\n[Metadata] Brand: ${body.sourceBrand || 'n/a'} | Project: ${body.project || 'n/a'} | Page: ${body.sourcePage || 'n/a'} | Marketing Opt-In: ${body.marketingConsent === true ? 'Yes' : 'No'}`
      : ''

  const nameParts = name.split(/\s+/)

  // Unauthenticated enquiry: link_unverified_enquiry_customer() never overwrites existing PII
  let customerId: string | null = null
  const { data: rpcCustomerId } = await supabase.rpc('link_unverified_enquiry_customer', {
    p_email: normalizedEmail,
    p_first_name: nameParts[0] || name,
    p_last_name: nameParts.slice(1).join(' ') || null,
  })
  if (rpcCustomerId) {
    customerId = String(rpcCustomerId)
  }

  const { data: inquiry, error } = await supabase
    .from('inquiries')
    .insert({
      name,
      email: normalizedEmail,
      subject,
      message: `${message}${metadataSuffix}`,
      customer_id: customerId,
      status: 'new',
      source,
    })
    .select('id')
    .single()

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }

  if (inquiry?.id) {
    await emailEnquiry(supabase, { id: inquiry.id, name, email: normalizedEmail, subject })
  }

  let leadNumber: string | null = null
  if (customerId && inquiry?.id) {
    const generatedLeadNumber = `LD-${Date.now().toString().slice(-6)}`
    const { error: leadErr } = await supabase.from('leads').insert({
      lead_number: generatedLeadNumber,
      customer_id: customerId,
      originating_inquiry_id: inquiry.id,
      lead_source: source === 'contact_form' ? 'website_enquiry' : source,
      enquiry_type: validEnquiryType,
      status: 'new',
      priority: 'normal',
    })
    if (!leadErr) {
      leadNumber = generatedLeadNumber
    }
  }

  return NextResponse.json({
    ok: true,
    inquiryId: inquiry?.id ?? null,
    leadNumber,
  })
}
