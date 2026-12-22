import { NextResponse } from 'next/server'
import { getChatbotSettings } from '@/lib/chatbot/settings'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { settings } = await getChatbotSettings()
  return NextResponse.json({ ok: true, settings })
}
