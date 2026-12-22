import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { recordAuditLog } from '@/lib/admin/audit'
import {
  ChatbotSettingsSchema,
  getChatbotSettings,
  saveChatbotSettings,
} from '@/lib/chatbot/settings'

export async function GET() {
  try {
    await requireAdminSession('settings:read')
    const { settings, source } = await getChatbotSettings()
    return NextResponse.json({ ok: true, settings, source })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load chatbot settings.' }, { status: 500 })
  }
}

export async function PUT(req: Request) {
  try {
    const { profile } = await requireAdminSession('settings:manage')
    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 })
    }

    const parsed = ChatbotSettingsSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Invalid chatbot settings.', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { settings: before } = await getChatbotSettings()
    const saved = await saveChatbotSettings(parsed.data, profile.id)

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'settings.chatbot.updated',
      entityType: 'store_settings',
      entityId: 'chatbot',
      beforeData: before,
      afterData: saved.settings,
    })

    revalidatePath('/', 'layout')

    return NextResponse.json({
      ok: true,
      settings: saved.settings,
      persistedTo: saved.persistedTo,
    })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to save chatbot settings.' }, { status: 500 })
  }
}
