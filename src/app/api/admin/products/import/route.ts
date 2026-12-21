import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { validateProductCsv } from '@/lib/admin/csv'
import { recordAuditLog } from '@/lib/admin/audit'

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('products:write')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const body = (await req.json().catch(() => null)) as { csv?: string } | null
    if (!body?.csv || typeof body.csv !== 'string') {
      return NextResponse.json({ ok: false, error: 'Missing csv payload.' }, { status: 400 })
    }

    const { rows, errors } = validateProductCsv(body.csv)
    if (errors.length > 0) {
      return NextResponse.json(
        {
          ok: false,
          error: `Validation failed with ${errors.length} error(s). No records were modified.`,
          errors,
        },
        { status: 422 }
      )
    }

    const hasCosts = rows.some((r) => r.cost_price_gbp !== undefined)
    if (hasCosts && !hasPermission(profile.permissions, 'products:cost_write')) {
      return NextResponse.json(
        { ok: false, error: 'Missing permission: products:cost_write for cost_price_gbp column.' },
        { status: 403 }
      )
    }

    const hasPublish = rows.some((r) => r.status === 'published' || r.status === 'archived')
    if (hasPublish && !hasPermission(profile.permissions, 'products:publish')) {
      return NextResponse.json(
        { ok: false, error: 'Missing permission: products:publish for status updates.' },
        { status: 403 }
      )
    }

    let createdCount = 0
    let updatedCount = 0

    for (const row of rows) {
      const { data: existing } = await db
        .from('products')
        .select('id')
        .eq('slug', row.slug)
        .maybeSingle()

      if (existing) {
        // Only update fields that were explicitly provided (never clobber valid data)
        const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
        if (row.name !== undefined) patch.name = row.name
        if (row.product_type !== undefined) patch.product_type = row.product_type
        if (row.subtype !== undefined) patch.subtype = row.subtype
        if (row.status !== undefined) patch.status = row.status
        if (row.price_gbp !== undefined) patch.price_gbp = row.price_gbp
        if (row.compare_at_gbp !== undefined) patch.compare_at_gbp = row.compare_at_gbp
        if (row.short_description !== undefined) patch.short_description = row.short_description
        if (row.tags !== undefined) patch.tags = row.tags

        await db.from('products').update(patch).eq('id', existing.id)

        if (row.sku) {
          const { data: existingVar } = await db
            .from('product_variants')
            .select('id')
            .eq('sku', row.sku)
            .maybeSingle()

          const varPatch: Record<string, unknown> = { updated_at: new Date().toISOString() }
          if (row.variant_title !== undefined) varPatch.title = row.variant_title
          if (row.price_gbp !== undefined) varPatch.price_gbp = row.price_gbp
          if (row.compare_at_gbp !== undefined) varPatch.compare_at_gbp = row.compare_at_gbp
          if (row.cost_price_gbp !== undefined) varPatch.cost_price_gbp = row.cost_price_gbp
          if (row.stock_count !== undefined) varPatch.stock_count = row.stock_count

          if (existingVar) {
            await db.from('product_variants').update(varPatch).eq('id', existingVar.id)
          } else {
            await db.from('product_variants').insert({
              product_id: existing.id,
              sku: row.sku,
              title: row.variant_title ?? row.sku,
              price_gbp: row.price_gbp ?? 0,
              compare_at_gbp: row.compare_at_gbp ?? null,
              cost_price_gbp: row.cost_price_gbp ?? null,
              stock_count: row.stock_count ?? 0,
            })
          }
        }
        updatedCount++
      } else {
        if (!row.name || row.price_gbp === undefined) {
          return NextResponse.json(
            {
              ok: false,
              error: `Row ${row.rowNumber}: new product "${row.slug}" requires name and price_gbp.`,
              errors: [{ row: row.rowNumber, field: 'name', message: 'Required for new product.' }],
            },
            { status: 422 }
          )
        }

        const { data: inserted } = await db
          .from('products')
          .insert({
            slug: row.slug,
            name: row.name,
            product_type: row.product_type ?? 'bicycle',
            subtype: row.subtype ?? null,
            status: row.status ?? 'draft',
            price_gbp: row.price_gbp,
            compare_at_gbp: row.compare_at_gbp ?? null,
            short_description: row.short_description ?? null,
            tags: row.tags ?? [],
          })
          .select('id')
          .single()

        if (inserted && row.sku) {
          await db.from('product_variants').insert({
            product_id: inserted.id,
            sku: row.sku,
            title: row.variant_title ?? 'Default',
            price_gbp: row.price_gbp,
            compare_at_gbp: row.compare_at_gbp ?? null,
            cost_price_gbp: row.cost_price_gbp ?? null,
            stock_count: row.stock_count ?? 0,
          })
        }
        createdCount++
      }
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'product.csv_imported',
      entityType: 'product',
      afterData: { rowsProcessed: rows.length, createdCount, updatedCount },
    })

    return NextResponse.json({ ok: true, createdCount, updatedCount })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'CSV import failed.' }, { status: 500 })
  }
}
