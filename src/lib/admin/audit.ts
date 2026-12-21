import { createSupabaseServiceClient } from '@/lib/supabase/server'

export interface AuditLogInput {
  actorId: string | null
  actorEmail: string
  action: string
  entityType: string
  entityId?: string | null
  beforeData?: Record<string, unknown> | null
  afterData?: Record<string, unknown> | null
  ipAddress?: string | null
  userAgent?: string | null
}

/**
 * Writes an immutable audit event to public.audit_logs.
 * Audit records cannot be edited or deleted via the admin interface.
 */
export async function recordAuditLog(
  input: AuditLogInput
): Promise<{ ok: boolean; error?: string }> {
  const service = createSupabaseServiceClient()
  if (!service) {
    return { ok: false, error: 'Supabase service client not configured.' }
  }

  const { error } = await service.from('audit_logs').insert({
    actor_id: input.actorId,
    actor_email: input.actorEmail,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    before_data: input.beforeData ?? null,
    after_data: input.afterData ?? null,
    ip_address: input.ipAddress ?? null,
    user_agent: input.userAgent ?? null,
  })

  if (error) {
    return { ok: false, error: error.message }
  }

  return { ok: true }
}
