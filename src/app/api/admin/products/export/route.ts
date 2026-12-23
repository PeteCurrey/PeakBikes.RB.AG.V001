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
        slug, name, product_type, subtype, status, compare_at_gbp, tax_class, tags, specs, geometry,
        brands!products_brand_id_fkey ( name ), categories!products_category_id_fkey ( slug ),
        product_variants ( sku, barcode_gtin, title, price_gbp, compare_at_gbp, cost_price_gbp, weight_grams, shipping_class, option_values, is_active,
          inventory_levels ( on_hand ) )
      `
      )
      .order('name', { ascending: true })

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    // The same columns the import reads, so a file can be changed and loaded back
    const rows = (data ?? []).flatMap((p: any) =>
      ((p.product_variants as any[]) ?? []).filter((v) => v.is_active !== false).map((v): Record<string, unknown> => ({
        slug: p.slug,
        name: p.name,
        brand: p.brands?.name,
        category: p.categories?.slug,
        product_type: p.product_type,
        subtype: p.subtype,
        status: p.status === 'scheduled' ? '' : p.status,
        sku: v.sku,
        barcode: v.barcode_gtin,
        variant_title: v.title,
        price_gbp: v.price_gbp,
        compare_at_gbp: v.compare_at_gbp ?? p.compare_at_gbp,
        ...(canReadCost && { cost_price_gbp: v.cost_price_gbp }),
        stock_count: ((v.inventory_levels as any[]) ?? []).reduce((sum, level) => sum + Number(level.on_hand), 0),
        weight_grams: v.weight_grams,
        shipping_class: v.shipping_class,
        tax_class: p.tax_class,
        tags: Array.isArray(p.tags) ? p.tags.join('|') : '',
        ...Object.fromEntries(Object.entries(v.option_values ?? {}).map(([key, value]) => [`option:${key.toLowerCase()}`, value])),
        ...Object.fromEntries(Object.entries(p.specs ?? {}).map(([key, value]) => [`spec:${key}`, value])),
        ...Object.fromEntries(Object.entries(p.geometry ?? {}).map(([key, value]) => [`geometry:${key}`, value])),
      }))
    )
    const headers = [...new Set(rows.flatMap((row) => Object.keys(row)))]
    const lines = [headers, ...rows.map((row) => headers.map((header) => row[header]))].map((line) => line.map(escapeCsvCell).join(','))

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
