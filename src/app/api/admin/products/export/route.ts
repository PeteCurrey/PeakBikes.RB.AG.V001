import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { escapeCsvCell } from '@/lib/admin/csv'

export async function GET() {
  try {
    const { profile } = await requireAdminSession('products:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const canReadCost = hasPermission(profile.permissions, 'products:cost_read')

    const { data, error } = await db
      .from('products')
      .select(
        `
        slug, name, product_type, subtype, status, price_gbp, compare_at_gbp, tags,
        product_variants ( sku, title, price_gbp, cost_price_gbp, stock_count )
      `
      )
      .order('name', { ascending: true })

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    const headers = [
      'slug',
      'name',
      'product_type',
      'subtype',
      'status',
      'sku',
      'variant_title',
      'price_gbp',
      'compare_at_gbp',
      ...(canReadCost ? ['cost_price_gbp'] : []),
      'stock_count',
      'tags',
    ]

    const lines = [headers.join(',')]
    for (const p of data ?? []) {
      const variants = (p.product_variants as any[]) ?? []
      if (variants.length === 0) {
        lines.push(
          [
            p.slug,
            p.name,
            p.product_type,
            p.subtype ?? '',
            p.status,
            '',
            '',
            p.price_gbp,
            p.compare_at_gbp ?? '',
            ...(canReadCost ? [''] : []),
            '',
            Array.isArray(p.tags) ? p.tags.join('|') : '',
          ]
            .map(escapeCsvCell)
            .join(',')
        )
      } else {
        for (const v of variants) {
          lines.push(
            [
              p.slug,
              p.name,
              p.product_type,
              p.subtype ?? '',
              p.status,
              v.sku,
              v.title,
              v.price_gbp,
              p.compare_at_gbp ?? '',
              ...(canReadCost ? [v.cost_price_gbp ?? ''] : []),
              v.stock_count,
              Array.isArray(p.tags) ? p.tags.join('|') : '',
            ]
              .map(escapeCsvCell)
              .join(',')
          )
        }
      }
    }

    return new NextResponse(lines.join('\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="peak-bikes-catalogue.csv"',
      },
    })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Export failed.' }, { status: 500 })
  }
}
