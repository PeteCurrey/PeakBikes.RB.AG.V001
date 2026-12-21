import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { customerAddressSchema } from '@/lib/customer/validation'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const addressUpdateSchema = customerAddressSchema.extend({
  id: z.string().uuid(),
})

export async function GET() {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data, error } = await db
      .from('customer_addresses')
      .select('*')
      .eq('customer_id', customer.id)
      .order('is_default_shipping', { ascending: false })
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json(
      { ok: true, addresses: data ?? [] },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load addresses.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const parsed = customerAddressSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid address.' },
        { status: 400 }
      )
    }

    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    if (parsed.data.isDefaultShipping) {
      await db
        .from('customer_addresses')
        .update({ is_default_shipping: false })
        .eq('customer_id', customer.id)
        .eq('is_default_shipping', true)
    }
    if (parsed.data.isDefaultBilling) {
      await db
        .from('customer_addresses')
        .update({ is_default_billing: false })
        .eq('customer_id', customer.id)
        .eq('is_default_billing', true)
    }

    const { data, error } = await db
      .from('customer_addresses')
      .insert({
        customer_id: customer.id,
        label: parsed.data.label || null,
        recipient_name: parsed.data.recipientName,
        phone: parsed.data.phone || null,
        line1: parsed.data.line1,
        line2: parsed.data.line2 || null,
        city: parsed.data.city,
        county: parsed.data.county || null,
        postcode: parsed.data.postcode,
        country: parsed.data.country,
        is_default_shipping: parsed.data.isDefaultShipping,
        is_default_billing: parsed.data.isDefaultBilling,
      })
      .select('*')
      .single()

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: error?.message ?? 'Failed to save address.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ ok: true, address: data }, { status: 201 })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to save address.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const parsed = addressUpdateSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid address update.' },
        { status: 400 }
      )
    }

    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    // Verify ownership before mutating defaults
    const { data: existing } = await db
      .from('customer_addresses')
      .select('id')
      .eq('id', parsed.data.id)
      .eq('customer_id', customer.id)
      .maybeSingle()

    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Address not found.' }, { status: 404 })
    }

    if (parsed.data.isDefaultShipping) {
      await db
        .from('customer_addresses')
        .update({ is_default_shipping: false })
        .eq('customer_id', customer.id)
        .eq('is_default_shipping', true)
        .neq('id', parsed.data.id)
    }
    if (parsed.data.isDefaultBilling) {
      await db
        .from('customer_addresses')
        .update({ is_default_billing: false })
        .eq('customer_id', customer.id)
        .eq('is_default_billing', true)
        .neq('id', parsed.data.id)
    }

    const { data, error } = await db
      .from('customer_addresses')
      .update({
        label: parsed.data.label || null,
        recipient_name: parsed.data.recipientName,
        phone: parsed.data.phone || null,
        line1: parsed.data.line1,
        line2: parsed.data.line2 || null,
        city: parsed.data.city,
        county: parsed.data.county || null,
        postcode: parsed.data.postcode,
        country: parsed.data.country,
        is_default_shipping: parsed.data.isDefaultShipping,
        is_default_billing: parsed.data.isDefaultBilling,
        updated_at: new Date().toISOString(),
      })
      .eq('id', parsed.data.id)
      .eq('customer_id', customer.id)
      .select('*')
      .single()

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: error?.message ?? 'Failed to update address.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ ok: true, address: data })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to update address.' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const { searchParams } = new URL(req.url)
    const id = z.string().uuid().safeParse(searchParams.get('id'))
    if (!id.success) {
      return NextResponse.json({ ok: false, error: 'Valid address id required.' }, { status: 400 })
    }

    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { error, count } = await db
      .from('customer_addresses')
      .delete({ count: 'exact' })
      .eq('id', id.data)
      .eq('customer_id', customer.id)

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
    if (!count) {
      return NextResponse.json({ ok: false, error: 'Address not found.' }, { status: 404 })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to delete address.' }, { status: 500 })
  }
}
