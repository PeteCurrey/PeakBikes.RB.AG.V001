import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'
import { checkRequiredEnvVars } from '@/lib/admin/integrations'

export async function GET() {
  try {
    await requireAdminSession('settings:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const [intRes, whRes] = await Promise.all([
      db.from('integrations').select('*').order('category').order('name'),
      db.from('webhook_events').select('*').order('created_at', { ascending: false }).limit(50),
    ])

    const integrations = (intRes.data ?? []).map((row: any) => {
      const envCheck = checkRequiredEnvVars(row.required_env_vars ?? [])
      return {
        ...row,
        envConfigured: envCheck.configured,
        missingEnvVars: envCheck.missing,
        effectiveStatus:
          row.status === 'disabled'
            ? 'disabled'
            : envCheck.configured
              ? 'connected'
              : 'awaiting_credentials',
      }
    })

    return NextResponse.json({ ok: true, integrations, webhookEvents: whRes.data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load integrations.' }, { status: 500 })
  }
}

const patchIntegrationSchema = z.object({
  key: z.string().min(1),
  status: z.enum(['connected', 'awaiting_credentials', 'error', 'disabled']).optional(),
  configJson: z.record(z.string(), z.unknown()).optional(),
  retrySync: z.boolean().optional(),
})

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('settings:manage')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = patchIntegrationSchema.safeParse(await req.json())
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid payload.' }, { status: 400 })

    const { data: current } = await db
      .from('integrations')
      .select('*')
      .eq('key', parsed.data.key)
      .single()

    if (!current) return NextResponse.json({ ok: false, error: 'Integration not found.' }, { status: 404 })

    const envCheck = checkRequiredEnvVars(current.required_env_vars ?? [])
    const patch: Record<string, unknown> = {
      updated_by: profile.id,
      updated_at: new Date().toISOString(),
    }

    if (parsed.data.configJson !== undefined) patch.config_json = parsed.data.configJson
    if (parsed.data.status !== undefined) patch.status = parsed.data.status
    if (parsed.data.retrySync) {
      if (envCheck.configured) {
        patch.status = 'connected'
        patch.last_synced_at = new Date().toISOString()
        patch.last_error = null
      } else {
        patch.status = 'awaiting_credentials'
        patch.last_error = `Missing environment variables: ${envCheck.missing.join(', ')}`
      }
    }

    const { data: updated, error } = await db
      .from('integrations')
      .update(patch)
      .eq('key', parsed.data.key)
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'integration.updated',
      entityType: 'integration',
      entityId: parsed.data.key,
      afterData: { status: updated.status, retrySync: Boolean(parsed.data.retrySync) },
    })

    return NextResponse.json({ ok: true, integration: updated })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update integration.' }, { status: 500 })
  }
}
