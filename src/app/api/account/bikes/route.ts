import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import {
  addDaysIsoDate,
  generateOwnershipReference,
  normalizeSerialNumber,
} from '@/lib/customer/bikes'
import { createCustomerNotification } from '@/lib/customer/notifications'
import { recordRetentionEvent } from '@/lib/customer/peak-club'
import {
  PRIVATE_CUSTOMER_DOC_BUCKET,
  validateCustomerDocumentFile,
} from '@/lib/storage/customer-documents'
import { recordAuditLog } from '@/lib/admin/audit'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const componentInputSchema = z.object({
  category: z.enum([
    'fork',
    'rear_shock',
    'brakes',
    'drivetrain',
    'wheels',
    'tyres',
    'dropper_post',
    'handlebars',
    'saddle',
    'other',
  ]),
  manufacturer: z.string().trim().min(1).max(120),
  model: z.string().trim().min(1).max(160),
  serial_number: z.string().trim().max(120).optional().nullable(),
  origin_type: z.enum(['original', 'upgrade', 'replacement']).default('original'),
})

const registerBikeSchema = z.object({
  purchase_source: z.enum(['peak_bikes', 'external']),
  order_id: z.string().uuid().optional().nullable(),
  order_item_id: z.string().uuid().optional().nullable(),
  manufacturer: z.string().trim().min(1).max(120),
  model: z.string().trim().min(1).max(160),
  model_year: z.coerce.number().int().min(1970).max(2100).optional().nullable(),
  bike_category: z
    .enum(['mtb', 'road', 'gravel', 'emtb', 'hybrid', 'bmx', 'kids', 'other'])
    .default('mtb'),
  frame_size: z.string().trim().max(40).optional().nullable(),
  colour: z.string().trim().max(80).optional().nullable(),
  frame_serial_number: z.string().trim().max(120).optional().nullable(),
  purchase_date: z.string().trim().max(32).optional().nullable(),
  purchase_location: z.string().trim().max(160).optional().nullable(),
  original_retailer: z.string().trim().max(160).optional().nullable(),
  registration_notes: z.string().trim().max(2000).optional().nullable(),
  is_primary: z.boolean().optional(),
  components: z.array(componentInputSchema).max(20).optional(),
})

export async function GET() {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const [bikesRes, ordersRes] = await Promise.all([
      db
        .from('customer_bikes')
        .select(
          `
          id, ownership_reference, order_id, order_item_id, product_id, variant_id,
          manufacturer, model, model_year, bike_category, frame_size, colour,
          frame_serial_number, purchase_date, purchase_source, purchase_location,
          original_retailer, registration_date, verification_status, warranty_status,
          is_primary, image_url, specs_snapshot, created_at, updated_at
        `
        )
        .eq('customer_id', customer.id)
        .order('is_primary', { ascending: false })
        .order('created_at', { ascending: false }),
      db
        .from('orders')
        .select(
          `
          id, order_number, created_at, status,
          order_items (
            id, product_id, variant_id, product_name, variant_title, sku, qty_ordered,
            products ( id, name, image_url, specs, product_type, subtype, brands!products_brand_id_fkey ( name ) )
          )
        `
        )
        .eq('customer_id', customer.id)
        .neq('status', 'cancelled')
        .order('created_at', { ascending: false })
        .limit(30),
    ])

    if (bikesRes.error) {
      return NextResponse.json({ ok: false, error: bikesRes.error.message }, { status: 500 })
    }

    return NextResponse.json(
      {
        ok: true,
        bikes: bikesRes.data ?? [],
        eligibleOrders: ordersRes.data ?? [],
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load bikes.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const contentType = req.headers.get('content-type') || ''
    let payloadRaw: unknown
    let proofFile: File | null = null

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData()
      const jsonText = formData.get('payload')
      if (typeof jsonText !== 'string') {
        return NextResponse.json({ ok: false, error: 'Missing bike payload.' }, { status: 400 })
      }
      payloadRaw = JSON.parse(jsonText)
      const fileEntry = formData.get('proofFile')
      if (fileEntry instanceof File && fileEntry.size > 0) {
        proofFile = fileEntry
      }
    } else {
      payloadRaw = await req.json()
    }

    const parsed = registerBikeSchema.safeParse(payloadRaw)
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid bike registration details.' },
        { status: 400 }
      )
    }
    const input = parsed.data

    if (proofFile) {
      const v = validateCustomerDocumentFile(proofFile)
      if (v.ok === false) {
        return NextResponse.json({ ok: false, error: v.error }, { status: 400 })
      }
    }

    const normalizedSerial = normalizeSerialNumber(input.frame_serial_number)
    if (normalizedSerial) {
      const { data: existingSerial } = await db
        .from('customer_bikes')
        .select('id, customer_id, ownership_reference')
        .ilike('frame_serial_number', normalizedSerial)
        .neq('verification_status', 'rejected')
        .limit(1)
        .maybeSingle()

      if (existingSerial) {
        return NextResponse.json(
          {
            ok: false,
            code: 'duplicate_serial',
            error:
              existingSerial.customer_id === customer.id
                ? `This frame serial number is already registered in your account (${existingSerial.ownership_reference}).`
                : 'This frame serial number is already registered on Peak Bikes. Please contact Support if you need to dispute or transfer ownership.',
          },
          { status: 409 }
        )
      }
    }

    let orderId: string | null = null
    let orderItemId: string | null = null
    let productId: string | null = null
    let variantId: string | null = null
    let imageUrl: string | null = null
    let specsSnapshot: Record<string, unknown> = {}
    let verificationStatus: 'pending' | 'verified' = 'pending'
    let verifiedAt: string | null = null
    let purchaseDate = input.purchase_date || null

    if (input.purchase_source === 'peak_bikes') {
      if (!input.order_id || !input.order_item_id) {
        return NextResponse.json(
          { ok: false, error: 'Please select your Peak Bikes order and item to verify purchase.' },
          { status: 400 }
        )
      }

      const { data: orderRow } = await db
        .from('orders')
        .select('id, customer_id, status, payment_status, created_at')
        .eq('id', input.order_id)
        .eq('customer_id', customer.id)
        .maybeSingle()

      if (!orderRow || orderRow.status === 'cancelled') {
        return NextResponse.json(
          { ok: false, error: 'Selected Peak Bikes order could not be verified for your account.' },
          { status: 400 }
        )
      }

      const { data: itemRow } = await db
        .from('order_items')
        .select('id, order_id, product_id, variant_id, products ( image_url, specs )')
        .eq('id', input.order_item_id)
        .eq('order_id', orderRow.id)
        .maybeSingle()

      if (!itemRow) {
        return NextResponse.json(
          { ok: false, error: 'Selected order item does not belong to that order.' },
          { status: 400 }
        )
      }

      orderId = orderRow.id
      orderItemId = itemRow.id
      productId = itemRow.product_id ?? null
      variantId = itemRow.variant_id ?? null
      const prod = Array.isArray(itemRow.products) ? itemRow.products[0] : itemRow.products
      imageUrl = prod?.image_url ?? null
      specsSnapshot = (prod?.specs as Record<string, unknown>) ?? {}
      if (!purchaseDate && orderRow.created_at) {
        purchaseDate = String(orderRow.created_at).slice(0, 10)
      }
      if (orderRow.payment_status === 'paid') {
        verificationStatus = 'verified'
        verifiedAt = new Date().toISOString()
      }
    }

    if (input.is_primary) {
      await db
        .from('customer_bikes')
        .update({ is_primary: false })
        .eq('customer_id', customer.id)
    }

    const ownershipRef = generateOwnershipReference()
    const { data: createdBike, error: insertErr } = await db
      .from('customer_bikes')
      .insert({
        ownership_reference: ownershipRef,
        customer_id: customer.id,
        order_id: orderId,
        order_item_id: orderItemId,
        product_id: productId,
        variant_id: variantId,
        manufacturer: input.manufacturer,
        model: input.model,
        model_year: input.model_year ?? null,
        bike_category: input.bike_category,
        frame_size: input.frame_size ?? null,
        colour: input.colour ?? null,
        frame_serial_number: normalizedSerial,
        purchase_date: purchaseDate,
        purchase_source: input.purchase_source,
        purchase_location:
          input.purchase_source === 'peak_bikes'
            ? 'Peak Bikes Online'
            : input.purchase_location ?? null,
        original_retailer:
          input.purchase_source === 'peak_bikes'
            ? 'Peak Bikes'
            : input.original_retailer ?? null,
        verification_status: verificationStatus,
        verified_at: verifiedAt,
        is_primary: Boolean(input.is_primary),
        image_url: imageUrl,
        specs_snapshot: specsSnapshot,
        registration_notes: input.registration_notes ?? null,
      })
      .select('*')
      .single()

    if (insertErr || !createdBike) {
      return NextResponse.json(
        { ok: false, error: insertErr?.message || 'Failed to register bike.' },
        { status: 500 }
      )
    }

    await db.from('bike_ownership_history').insert({
      bike_id: createdBike.id,
      customer_id: customer.id,
      event_type: 'registered',
      previous_status: null,
      new_status: verificationStatus,
      note:
        verificationStatus === 'verified'
          ? 'Registered and verified against Peak Bikes order history.'
          : 'Registered by customer; awaiting administrative verification.',
      actor_type: 'customer',
      actor_id: customer.id,
    })

    if (input.components && input.components.length > 0) {
      await db.from('bike_components').insert(
        input.components.map((c) => ({
          bike_id: createdBike.id,
          customer_id: customer.id,
          category: c.category,
          manufacturer: c.manufacturer,
          model: c.model,
          serial_number: c.serial_number ?? null,
          origin_type: c.origin_type,
          status: 'active',
          installed_at: purchaseDate ?? new Date().toISOString().slice(0, 10),
        }))
      )
    }

    // Seed baseline general maintenance tasks from active recommendations
    const { data: recs } = await db
      .from('maintenance_recommendations')
      .select('id, title, category, interval_days, guidance_source')
      .eq('is_active', true)
      .limit(10)

    if (recs && recs.length > 0) {
      const todayIso = new Date().toISOString().slice(0, 10)
      await db.from('bike_maintenance_tasks').insert(
        recs.map((r: any) => ({
          bike_id: createdBike.id,
          customer_id: customer.id,
          recommendation_id: r.id,
          title: r.title,
          category: r.category,
          guidance_source: r.guidance_source,
          interval_days: r.interval_days ?? 90,
          next_due_at: addDaysIsoDate(todayIso, r.interval_days ?? 90),
          status: 'upcoming',
        }))
      )
    }

    if (proofFile) {
      const safeName = proofFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const storagePath = `bikes/${customer.id}/${createdBike.id}/${Date.now()}-${safeName}`
      const bytes = await proofFile.arrayBuffer()
      const { error: upErr } = await db.storage
        .from(PRIVATE_CUSTOMER_DOC_BUCKET)
        .upload(storagePath, bytes, {
          contentType: proofFile.type,
          upsert: false,
        })
      if (!upErr) {
        await db.from('order_documents').insert({
          customer_id: customer.id,
          bike_id: createdBike.id,
          order_id: orderId,
          doc_type: 'proof_of_purchase',
          title: `${input.manufacturer} ${input.model} — Proof of Purchase`,
          storage_bucket: PRIVATE_CUSTOMER_DOC_BUCKET,
          storage_path: storagePath,
          file_name: proofFile.name,
          mime_type: proofFile.type,
          file_size_bytes: proofFile.size,
        })
      }
    }

    await createCustomerNotification({
      customerId: customer.id,
      eventType: 'bike_registered',
      title: `Bike registered (${ownershipRef})`,
      body: `${input.manufacturer} ${input.model} has been added to My Bikes (${verificationStatus === 'verified' ? 'Verified' : 'Pending Verification'}).`,
      actionUrl: `/account/bikes/${createdBike.id}`,
      entityType: 'customer_bike',
      entityId: createdBike.id,
    })

    await recordAuditLog({
      actorId: customer.authUserId,
      actorEmail: customer.email,
      action: 'customer.bike.registered',
      entityType: 'customer_bike',
      entityId: createdBike.id,
      afterData: {
        customerId: customer.id,
        ownershipReference: ownershipRef,
        purchaseSource: input.purchase_source,
        verificationStatus,
      },
    })

    const { count: existingBikeCount } = await db
      .from('customer_bikes')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customer.id)

    await recordRetentionEvent({
      customerId: customer.id,
      authUserId: customer.authUserId,
      email: customer.email,
      eventType: (existingBikeCount ?? 0) <= 1 ? 'first_bike_registered' : 'additional_bike_registered',
      entityType: 'customer_bike',
      entityId: createdBike.id,
      metadata: { category: input.bike_category, purchaseSource: input.purchase_source },
    })

    return NextResponse.json({ ok: true, bike: createdBike }, { status: 201 })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to register bike.' }, { status: 500 })
  }
}
