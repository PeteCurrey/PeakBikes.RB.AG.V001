import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { createTestDatabase } from '../support/database.mjs'

let db, supplier
const q = async (sql, args) => (await db.query(sql, args)).rows
const one = async (sql, args) => (await q(sql, args))[0]
const load = async (rows) => (await one('select import_products($1) r', [JSON.stringify(rows)])).r
const search = async (p) => (await one('select search_catalogue($1) r', [p])).r
const names = async (p) => Promise.all((await search(p)).ids.map(async (id) => (await one('select name from products where id = $1', [id])).name))
const tyre = (extra) => ({
  row: 2, slug: 'grip-tyre', name: 'Grip Tyre', brand: 'Test Brand', product_type: 'component', subtype: 'tyres', sku: 'GT-29', barcode: '5000000000011',
  price: 40, rrp: 50, cost: 20, weight_grams: 900, shipping_class: 'standard', options: { size: '29"' }, specs: { 'Wheel Size': '29"' },
  images: ['https://example.com/a.jpg'], image_rights: 'supplier', stock: 2, status: 'published', supplier: 'Test Supplier', supplier_sku: 'SUP-1', ...extra,
})
const refuse = async (rows) => {
  const error = await load(rows).then(() => assert.fail('should refuse'), (e) => e)
  return JSON.parse(error.detail)
}

before(async () => {
  db = await createTestDatabase()
  await db.exec(`insert into brands (slug, name) values ('test-brand', 'Test Brand'), ('other', 'Other Brand')`)
  supplier = (await one(`insert into suppliers (name, sells_online) values ('Test Supplier', true) returning id`)).id
})

test('a file with one bad row changes nothing and names every problem', async () => {
  const errors = await refuse([tyre(), tyre({ row: 3, sku: 'X', slug: 'x', barcode: '1', supplier_sku: 'SUP-9', brand: 'Nobody' }), { row: 4, price: 5 }])
  assert.deepEqual(errors.map((e) => [e.row, e.field]), [[3, 'brand'], [4, 'slug']])
  assert.equal((await q('select 1 from products')).length, 0)
})

test('an incomplete product is not published, by import or by hand', async () => {
  const errors = await refuse([tyre({ image_rights: undefined, cost: undefined, specs: undefined })])
  assert.match(errors[0].message, /cost price on every variant.*we may use every image.*specification/)
  await load([tyre({ status: undefined, image_rights: undefined })])
  await assert.rejects(q(`update products set status = 'published'`), /Grip Tyre cannot be published yet/)
})

test('items match on barcode or supplier code, never name, and blanks clear nothing', async () => {
  assert.deepEqual(await load([
    tyre(),
    tyre({ row: 3, sku: 'GT-27', barcode: '5000000000028', supplier_sku: 'SUP-2', price: 38, options: { size: '27.5"' }, stock: 0 }),
  ]), { created: 1, updated: 1, products: 0 })
  // Same name, different barcode and slug: a different product
  await load([tyre({ slug: 'grip-tyre-2', name: 'Grip Tyre', brand: 'Other Brand', sku: 'OT', barcode: '5000000000035', supplier_sku: 'SUP-3', price: 90, rrp: 90, stock: 0, specs: { 'Wheel Size': '26"' } })])
  assert.equal((await q('select 1 from products')).length, 2)
  await load([{ row: 2, supplier: 'Test Supplier', supplier_sku: 'SUP-1', price: 42 }])
  const v = await one(`select price_gbp::float price, barcode_gtin, weight_grams, cost_price_gbp::float cost from product_variants where sku = 'GT-29'`)
  assert.deepEqual(v, { price: 42, barcode_gtin: '5000000000011', weight_grams: 900, cost: 20 })
  const errors = await refuse([{ row: 2, barcode: '5000000000011', sku: 'OT', price: 1 }])
  assert.equal(errors[0].field, 'barcode')
  assert.deepEqual(await q(`select qty_change from inventory_movements where reason = 'Product import'`), [{ qty_change: 2 }])
})

test('supplier stock stays separate and a wrong file changes nothing', async () => {
  const stock = (rows, full = true) => one('select import_supplier_stock($1, $2, now(), $3) r', [supplier, JSON.stringify(rows), full])
  assert.deepEqual((await stock([{ supplier_sku: 'SUP-2', stock: 7, lead_time_days: 4 }, { barcode: '999', stock: 1 }])).r, { matched: 1, unknown: 1, unclear: 0, gone: 0 })
  await assert.rejects(stock([{ barcode: '999', stock: 1 }]), /No row matched/)
  assert.equal((await one(`select coalesce(sum(on_hand), 0)::int n from inventory_levels`)).n, 2)
  await stock([{ supplier_sku: 'SUP-1', stock: 1 }])
  assert.equal((await one(`select stock_level n from supplier_products where supplier_sku = 'SUP-2'`)).n, 0)
  await stock([{ supplier_sku: 'SUP-2', stock: 7 }], false)
})

test('search filters, counts and sorts on the server', async () => {
  const all = await search({ types: ['component'], facets: ['Wheel Size'] })
  assert.equal(all.total, 2)
  assert.deepEqual(all.price, { min: 38, max: 90 })
  assert.deepEqual(all.stock, { now: 1, any: 1 })
  assert.deepEqual(all.facets['spec:Wheel Size'].map((f) => [f.value, f.count]), [['26"', 1], ['29"', 1]])
  const one29 = await search({ facets: ['Wheel Size'], filters: { 'spec:Wheel Size': ['29"'] } })
  assert.equal(one29.total, 1)
  // The other wheel size stays on offer; the other brand does not
  assert.equal(one29.facets['spec:Wheel Size'].length, 2)
  assert.deepEqual(one29.facets.brand.map((f) => [f.value, f.count]), [['test-brand', 1], ['other', 0]])
  assert.equal((await search({ filters: { brand: ['other'], 'option:size': ['27.5"'] } })).total, 0)
  assert.equal((await search({ sale: true })).total, 1)
  assert.equal((await search({ q: 'grip other' })).total, 1)
  assert.equal((await search({ q: '5000000000028' })).total, 1)
  assert.equal((await search({ kinds: ['forks'] })).section_total, 0)
  assert.equal((await search({ max: 50 })).total, 1)
  await db.exec(`update products set published_at = now() + interval '1 day' where slug = 'grip-tyre-2'; update products set name = 'New Tyre' where slug = 'grip-tyre-2'`)
  assert.deepEqual(await names({ sort: 'newest' }), ['New Tyre', 'Grip Tyre'])
  assert.deepEqual(await names({ sort: 'price-asc' }), ['Grip Tyre', 'New Tyre'])
  assert.deepEqual(await names({ sort: 'price-asc', limit: 1, offset: 1 }), ['New Tyre'])
})

test('a list of 3,000 products still answers quickly', async () => {
  await db.exec(`insert into products (slug, name, product_type, subtype, status, price_gbp, in_stock, specs, published_at)
    select 'p' || g, 'Part ' || g, 'component', 'chains', 'published', g % 500, true, jsonb_build_object('Speeds', (g % 4 + 9)::text), now() from generate_series(1, 3000) g;
    insert into product_variants (product_id, sku, title, price_gbp) select id, 'S' || slug, 'One', price_gbp from products where slug ~ '^p[0-9]+$'; analyze`)
  const started = performance.now()
  const result = await search({ types: ['component'], facets: ['Speeds'], sort: 'price-asc' })
  const ms = performance.now() - started
  assert.equal(result.total, 3002)
  assert.equal(result.ids.length, 24)
  assert.ok(ms < 1500, `took ${Math.round(ms)} ms`)
  console.log(`search of 3,002 products: ${Math.round(ms)} ms`)
})
