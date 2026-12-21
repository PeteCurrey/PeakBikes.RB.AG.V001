import test from 'node:test'
import assert from 'node:assert/strict'
import { validateProductCsv } from '../csv.ts'
import { productInputSchema, PRODUCT_SUBTYPES, SPEC_TEMPLATES } from '../catalogue.ts'

test('validateProductCsv reports row and field errors without silently dropping', () => {
  const badCsv = [
    'slug,name,product_type,price_gbp,stock_count',
    'Bad Slug!,Valid Bike,bicycle,1999,5',
    'good-slug,Trail Bike,rocket,-50,3.5',
  ].join('\n')

  const { errors } = validateProductCsv(badCsv)
  assert.ok(errors.length >= 3)
  assert.equal(errors[0].row, 2)
  assert.equal(errors[0].field, 'slug')
  assert.ok(errors.some((e) => e.row === 3 && e.field === 'product_type'))
  assert.ok(errors.some((e) => e.row === 3 && e.field === 'price_gbp'))
  assert.ok(errors.some((e) => e.row === 3 && e.field === 'stock_count'))
})

test('validateProductCsv omits blank cells so existing fields are not overwritten', () => {
  const partialCsv = [
    'slug,name,price_gbp,short_description',
    'enduro-carbon-pro-29,,3799,',
  ].join('\n')

  const { rows, errors } = validateProductCsv(partialCsv)
  assert.equal(errors.length, 0)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].slug, 'enduro-carbon-pro-29')
  assert.equal(rows[0].price_gbp, 3799)
  assert.equal(rows[0].name, undefined)
  assert.equal(rows[0].short_description, undefined)
})

test('cycling product types and spec templates cover bikes, components, and accessories', () => {
  assert.ok(PRODUCT_SUBTYPES.bicycle.some((s) => s.slug === 'electric'))
  assert.ok(PRODUCT_SUBTYPES.component.some((s) => s.slug === 'groupset'))
  assert.ok(PRODUCT_SUBTYPES.accessory.some((s) => s.slug === 'helmet'))
  assert.ok(SPEC_TEMPLATES.bicycle.includes('Motor Torque'))
  assert.ok(SPEC_TEMPLATES.bicycle.includes('Battery Capacity'))

  const parsed = productInputSchema.safeParse({
    name: 'Peak Gravel Carbon',
    slug: 'peak-gravel-carbon',
    product_type: 'bicycle',
    subtype: 'gravel',
    price_gbp: 2499,
    variants: [
      { sku: 'PB-GRV-M', title: 'Medium', price_gbp: 2499, stock_count: 4 },
    ],
  })
  assert.equal(parsed.success, true)
})
