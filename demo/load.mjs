import { ALL_SECTIONS, sectionsForProduct } from '../src/config/shop.ts'
import { EXAMPLE_BRANDS, EXAMPLE_PRODUCTS } from './products.mjs'

/** 200 to 299 is the range shops use for their own codes, so these can never be a real product's. */
function barcode(n) {
  const digits = `299${String(n).padStart(9, '0')}`
  const sum = [...digits].reduce((total, digit, i) => total + Number(digit) * (i % 2 ? 3 : 1), 0)
  return digits + ((10 - (sum % 10)) % 10)
}
const sectionSlug = (section) => section.path.split('/').at(-1)

/** Loads the examples the way staff would: categories, brands, a supplier, then the product import. */
export async function loadExamples(db, pictures) {
  const parents = new Map()
  let order = 0
  for (const section of ALL_SECTIONS.filter((s) => !['/shop', '/sale', '/bikes/all'].includes(s.path))) {
    const top = section.path.split('/')[1]
    const { rows: [saved] } = await db.query(
      'insert into categories (slug, name, parent_id, sort_order) values ($1,$2,$3,$4) returning id',
      [sectionSlug(section), section.title, parents.get(top) ?? null, order++])
    if (!parents.has(top)) parents.set(top, saved.id)
  }
  for (const brand of EXAMPLE_BRANDS) {
    await db.query('insert into brands (slug, name) values ($1,$2) on conflict (slug) do nothing', [brand.slug, brand.name])
  }
  await db.query(`insert into suppliers (name, lead_time_days, sells_online, stock_max_age_hours) values ('Example Supplier', 5, true, 720)`)

  let n = 0
  const rows = EXAMPLE_PRODUCTS.flatMap((p) => p.variants.map((variant) => {
    n += 1
    const isBike = p.type === 'bicycle'
    const sections = sectionsForProduct(p.type, p.kind)
    return {
      row: n, slug: p.slug, name: p.name, brand: p.brand, category: sectionSlug(sections.at(-1)), product_type: p.type, subtype: p.kind,
      sku: `EX-${String(n).padStart(4, '0')}`, barcode: barcode(n), variant_title: variant.title,
      ...(variant.option && { options: { [variant.option]: variant.title } }),
      price: p.price, rrp: p.rrp, cost: Math.round(p.price * 50) / 100, stock: variant.stock,
      shipping_class: p.extra.ship ?? (isBike ? 'bike_freight' : 'standard'),
      tax_class: ['trail', 'full-face'].includes(p.kind) ? 'zero_rated_0' : 'standard_vat_20',
      short_description: 'Example product, for this preview only.',
      description: `This is an example listing. It shows how a ${p.name} would look in the shop. The price, stock and details are made up.`,
      specs: { ...p.specs, ...(p.extra.real && { MPN: p.extra.real }) }, geometry: p.extra.geometry ?? {},
      images: [`${pictures}/${p.slug}.svg`], image_rights: 'own', status: p.extra.status,
      ...(p.extra.supplier && { supplier: 'Example Supplier', supplier_sku: `SUP-${n}` }),
    }
  }))
  await db.query('select import_products($1)', [JSON.stringify(rows)])

  await db.query('update products set is_featured = true where slug = any($1)', [EXAMPLE_PRODUCTS.filter((p) => p.extra.featured).map((p) => p.slug)])
  for (const p of EXAMPLE_PRODUCTS.filter((item) => item.extra.supplier)) {
    await db.query(`update supplier_products set stock_level = $1, stock_checked_at = now() where variant_id in
      (select v.id from product_variants v join products x on x.id = v.product_id where x.slug = $2)`, [p.extra.supplier, p.slug])
  }
}
