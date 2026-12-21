import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// In-memory sliding window rate limit per IP (5 requests / 10 minutes)
const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX_REQUESTS = 5
const ipBuckets = new Map<string, number[]>()

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (ipBuckets.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS)
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipBuckets.set(ip, recent)
    return true
  }
  recent.push(now)
  ipBuckets.set(ip, recent)
  return false
}

export async function POST(req: Request) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'

  if (isRateLimited(ip)) {
    return NextResponse.json(
      { ok: false, error: 'Too many enquiries submitted. Please try again later.' },
      { status: 429 }
    )
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    return NextResponse.json(
      { ok: false, error: 'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and keys to .env.local.' },
      { status: 503 }
    )
  }

  let body: { name?: string; email?: string; subject?: string; message?: string; website_hp?: string }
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

  const supabase = createClient(url, key)
  const normalizedEmail = email.toLowerCase()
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
      subject: body.subject?.trim() || 'Website Inquiry',
      message,
      customer_id: customerId,
      status: 'new',
      source: 'contact_form',
    })
    .select('id')
    .single()

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }

  if (customerId && inquiry?.id) {
    await supabase.from('leads').insert({
      lead_number: `LD-${Date.now().toString().slice(-6)}`,
      customer_id: customerId,
      originating_inquiry_id: inquiry.id,
      lead_source: 'website_enquiry',
      enquiry_type: 'general',
      status: 'new',
      priority: 'normal',
    })
  }

  return NextResponse.json({ ok: true })
}
