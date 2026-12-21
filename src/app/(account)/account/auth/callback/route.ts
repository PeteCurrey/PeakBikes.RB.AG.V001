import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export async function GET(req: Request) {
  const { searchParams, origin } = new URL(req.url)
  const code = searchParams.get('code')
  const rawNext = searchParams.get('next') || '/account'
  // Prevent open-redirect attacks: allow only internal /account paths
  const safeNext = rawNext.startsWith('/account') ? rawNext : '/account'

  if (code) {
    const supabase = await createSupabaseServerClient()
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (!error) {
        return NextResponse.redirect(new URL(safeNext, origin))
      }
    }
  }

  return NextResponse.redirect(new URL('/account/login?error=auth_callback_failed', origin))
}
