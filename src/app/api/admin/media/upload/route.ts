import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('products:write')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const formData = await req.formData()
    const file = formData.get('file')
    const bucket = String(formData.get('bucket') || 'product-media')

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'File is required.' }, { status: 400 })
    }

    if (!['product-media', 'documents', 'brand-assets'].includes(bucket)) {
      return NextResponse.json({ ok: false, error: 'Invalid storage bucket.' }, { status: 400 })
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').toLowerCase()
    const path = `${Date.now()}-${safeName}`
    const buffer = Buffer.from(await file.arrayBuffer())

    const { error: uploadError } = await db.storage.from(bucket).upload(path, buffer, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    })

    if (uploadError) {
      return NextResponse.json({ ok: false, error: uploadError.message }, { status: 500 })
    }

    const { data: pub } = db.storage.from(bucket).getPublicUrl(path)

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'media.uploaded',
      entityType: 'storage',
      entityId: path,
      afterData: { bucket, size: file.size, contentType: file.type },
    })

    return NextResponse.json({
      ok: true,
      bucket,
      path,
      url: pub.publicUrl,
      size: file.size,
    })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Upload failed.' }, { status: 500 })
  }
}
