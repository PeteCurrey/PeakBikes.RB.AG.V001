import { NextResponse } from 'next/server'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import {
  customerEmailChangeSchema,
  customerProfileSchema,
} from '@/lib/customer/validation'
import { createSupabaseServerClient, createSupabaseServiceClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const { customer } = await requireCustomerSession()
    return NextResponse.json(
      { ok: true, profile: customer },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load profile.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const body = await req.json().catch(() => null)

    // Email change goes through Supabase Auth verified email-change flow
    if (body?.action === 'change_email') {
      const parsedEmail = customerEmailChangeSchema.safeParse(body)
      if (!parsedEmail.success) {
        return NextResponse.json(
          { ok: false, error: parsedEmail.error.issues[0]?.message ?? 'Invalid email address.' },
          { status: 400 }
        )
      }

      const supabase = await createSupabaseServerClient()
      if (!supabase) {
        return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
      }

      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
      const { error } = await supabase.auth.updateUser(
        { email: parsedEmail.data.newEmail.toLowerCase() },
        { emailRedirectTo: `${siteUrl}/account/auth/callback?next=/account/profile` }
      )

      if (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 400 })
      }

      return NextResponse.json({
        ok: true,
        message: 'Verification links sent. Confirm your new email address to complete the change.',
      })
    }

    const parsed = customerProfileSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid profile payload.' },
        { status: 400 }
      )
    }

    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: updated, error } = await db
      .from('customers')
      .update({
        first_name: parsed.data.firstName,
        last_name: parsed.data.lastName,
        phone: parsed.data.phone || null,
        preferred_units: parsed.data.preferredUnits,
        updated_at: new Date().toISOString(),
      })
      .eq('id', customer.id)
      .select('id, email, first_name, last_name, phone, preferred_units')
      .single()

    if (error || !updated) {
      return NextResponse.json(
        { ok: false, error: error?.message ?? 'Failed to update profile.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ ok: true, profile: updated })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to update profile.' }, { status: 500 })
  }
}
