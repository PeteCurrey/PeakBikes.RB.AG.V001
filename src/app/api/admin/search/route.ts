import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { ADMIN_NAVIGATION } from '@/lib/admin/navigation'

export interface GlobalSearchResult {
  id: string
  category: 'product' | 'order' | 'customer' | 'lead' | 'supplier' | 'page'
  title: string
  subtitle: string
  href: string
}

export async function GET(req: Request) {
  try {
    const { profile } = await requireAdminSession('dashboard:read')
    const { searchParams } = new URL(req.url)
    const q = (searchParams.get('q') ?? '').trim()

    if (q.length < 2) {
      return NextResponse.json({ ok: true, results: [] })
    }

    const results: GlobalSearchResult[] = []
    const db = createSupabaseServiceClient()
    const lowerQ = q.toLowerCase()

    // 1. Admin & Website Navigation Pages (permission-filtered)
    for (const group of ADMIN_NAVIGATION) {
      for (const item of group.items) {
        if (!hasPermission(profile.permissions, item.permission)) continue
        if (
          item.label.toLowerCase().includes(lowerQ) ||
          group.section.toLowerCase().includes(lowerQ)
        ) {
          results.push({
            id: `nav:${item.href}`,
            category: 'page',
            title: item.label,
            subtitle: `${group.section} · ${item.href}`,
            href: item.href,
          })
        }
      }
    }

    if (db) {
      // 2. Products (requires products:read)
      if (hasPermission(profile.permissions, 'products:read')) {
        const { data: products } = await db
          .from('products')
          .select('id, name, slug, price_gbp')
          .or(`name.ilike.%${q}%,slug.ilike.%${q}%`)
          .limit(5)

        for (const p of products ?? []) {
          results.push({
            id: `product:${p.id}`,
            category: 'product',
            title: p.name,
            subtitle: `/${p.slug} · £${Number(p.price_gbp).toFixed(2)}`,
            href: `/admin/products?q=${encodeURIComponent(p.slug)}`,
          })
        }
      }

      // 3. Leads / Enquiries (requires leads:read)
      if (hasPermission(profile.permissions, 'leads:read')) {
        const { data: inquiries } = await db
          .from('inquiries')
          .select('id, name, email, subject')
          .or(`name.ilike.%${q}%,email.ilike.%${q}%,subject.ilike.%${q}%`)
          .limit(5)

        for (const inq of inquiries ?? []) {
          results.push({
            id: `lead:${inq.id}`,
            category: 'lead',
            title: inq.name,
            subtitle: `${inq.email} · ${inq.subject ?? 'Enquiry'}`,
            href: `/admin/enquiries?q=${encodeURIComponent(inq.email)}`,
          })
        }
      }
    }

    return NextResponse.json({ ok: true, results: results.slice(0, 20) })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Search failed.' }, { status: 500 })
  }
}
