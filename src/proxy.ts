import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { contentSecurityPolicy, isPrivatePage } from '@/config/security.mjs'
import { resolvePublicRedirect } from '@/lib/storefront/redirects'

const PUBLIC_ADMIN_PATHS = new Set([
  '/admin/login',
  '/admin/mfa/enroll',
  '/admin/mfa/verify',
])

const PUBLIC_ACCOUNT_PATHS = new Set([
  '/account/login',
  '/account/register',
  '/account/forgot-password',
  '/account/reset-password',
  '/account/auth/callback',
])

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Private pages are built for each visit, so each gets a one-time code that its own scripts carry
  let response = NextResponse.next({ request })
  if (isPrivatePage(pathname)) {
    const policy = contentSecurityPolicy({
      nonce: Buffer.from(crypto.randomUUID()).toString('base64'),
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim(),
      development: process.env.NODE_ENV === 'development',
    })
    const headers = new Headers(request.headers)
    headers.set('Content-Security-Policy', policy)
    response = NextResponse.next({ request: { headers } })
    response.headers.set('Content-Security-Policy', policy)
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()

  const isConfigured =
    Boolean(url && anonKey) &&
    !url!.includes('your-project-ref.supabase.co') &&
    !anonKey!.includes('your-supabase-anon-key')

  if (!isConfigured) {
    return response
  }

  const supabase = createServerClient(url!, anonKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value)
          response.cookies.set(name, value, options)
        })
      },
    },
  })

  const isAdminRoute = pathname.startsWith('/admin') || pathname.startsWith('/api/admin')
  const isAccountRoute = pathname.startsWith('/account') || pathname.startsWith('/api/account')

  // 1. Enforce active 301/302 URL redirects on public storefront routes
  if (!isAdminRoute && !isAccountRoute && !pathname.startsWith('/api')) {
    const redirectHit = await resolvePublicRedirect(supabase, pathname)
    if (redirectHit) {
      const targetUrl = redirectHit.targetPath.startsWith('http')
        ? new URL(redirectHit.targetPath)
        : new URL(redirectHit.targetPath, request.url)
      return NextResponse.redirect(targetUrl, redirectHit.statusCode)
    }

    return response
  }

  // 2. Refresh & verify Supabase session for /admin/* and /account/*
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (isAdminRoute && !user && !PUBLIC_ADMIN_PATHS.has(pathname)) {
    if (pathname.startsWith('/api/admin')) {
      return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 })
    }
    const loginUrl = new URL('/admin/login', request.url)
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  if (isAccountRoute && !user && !PUBLIC_ACCOUNT_PATHS.has(pathname)) {
    if (pathname.startsWith('/api/account')) {
      return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 })
    }
    const loginUrl = new URL('/account/login', request.url)
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return response
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
    '/account/:path*',
    '/api/account/:path*',
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
