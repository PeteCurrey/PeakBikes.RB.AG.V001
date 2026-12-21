import { NextResponse } from 'next/server'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { PRIVATE_CUSTOMER_DOC_BUCKET } from '@/lib/storage/customer-documents'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const ALLOWED_AVATAR_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp'])
const MAX_AVATAR_BYTES = 2 * 1024 * 1024

export async function GET() {
  try {
    const { user, customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: authData } = await db.auth.admin.getUserById(user.id)
    const avatarPath = authData?.user?.user_metadata?.avatar_path
    if (
      typeof avatarPath !== 'string' ||
      !avatarPath.startsWith(`avatars/${customer.id}/`) ||
      avatarPath.includes('..')
    ) {
      return NextResponse.json({ ok: false, error: 'No avatar set.' }, { status: 404 })
    }

    const { data: blob, error } = await db.storage
      .from(PRIVATE_CUSTOMER_DOC_BUCKET)
      .download(avatarPath)

    if (error || !blob) {
      return NextResponse.json({ ok: false, error: 'Avatar not found.' }, { status: 404 })
    }

    const buf = await blob.arrayBuffer()
    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': blob.type || 'image/jpeg',
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load avatar.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { user, customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const formData = await req.formData()
    const file = formData.get('avatar')
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ ok: false, error: 'Please select an image file.' }, { status: 400 })
    }

    if (!ALLOWED_AVATAR_MIMES.has(file.type)) {
      return NextResponse.json(
        { ok: false, error: 'Avatar must be a PNG, JPEG, or WebP image.' },
        { status: 400 }
      )
    }

    if (file.size > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'Avatar image must be 2MB or smaller.' },
        { status: 400 }
      )
    }

    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
    const storagePath = `avatars/${customer.id}/avatar-${Date.now()}.${ext}`
    const bytes = await file.arrayBuffer()

    const { error: upErr } = await db.storage
      .from(PRIVATE_CUSTOMER_DOC_BUCKET)
      .upload(storagePath, bytes, { contentType: file.type, upsert: false })

    if (upErr) {
      return NextResponse.json({ ok: false, error: upErr.message }, { status: 500 })
    }

    const { data: authData } = await db.auth.admin.getUserById(user.id)
    const prevPath = authData?.user?.user_metadata?.avatar_path
    const prevMeta = authData?.user?.user_metadata ?? {}

    const { error: metaErr } = await db.auth.admin.updateUserById(user.id, {
      user_metadata: { ...prevMeta, avatar_path: storagePath },
    })

    if (metaErr) {
      return NextResponse.json({ ok: false, error: metaErr.message }, { status: 500 })
    }

    if (typeof prevPath === 'string' && prevPath.startsWith(`avatars/${customer.id}/`)) {
      await db.storage.from(PRIVATE_CUSTOMER_DOC_BUCKET).remove([prevPath])
    }

    return NextResponse.json({ ok: true, hasAvatar: true })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to upload avatar.' }, { status: 500 })
  }
}

export async function DELETE() {
  try {
    const { user, customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data: authData } = await db.auth.admin.getUserById(user.id)
    const prevPath = authData?.user?.user_metadata?.avatar_path
    const prevMeta = { ...(authData?.user?.user_metadata ?? {}) }
    delete prevMeta.avatar_path

    await db.auth.admin.updateUserById(user.id, { user_metadata: prevMeta })

    if (typeof prevPath === 'string' && prevPath.startsWith(`avatars/${customer.id}/`)) {
      await db.storage.from(PRIVATE_CUSTOMER_DOC_BUCKET).remove([prevPath])
    }

    return NextResponse.json({ ok: true, hasAvatar: false })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to remove avatar.' }, { status: 500 })
  }
}
