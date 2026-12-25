import test from 'node:test'
import assert from 'node:assert/strict'
import { fileAdapter } from '../../src/lib/suppliers/adapters.ts'
import { toImportRow, validateProductCsv } from '../../src/lib/admin/csv.ts'

test('a supplier file is read by its usual or given column names', async () => {
  const read = await fileAdapter.read({ file: 'EAN,Part No,Free Stock,Trade\n5000000000011,A1,10+,"£1,200.50"\n,B2,-3,' })
  assert.deepEqual(read, { errors: [], rows: [{ barcode: '5000000000011', supplier_sku: 'A1', stock: 10, cost: 1200.5 }, { supplier_sku: 'B2', stock: 0 }] })
  const mapped = await fileAdapter.read({ file: 'Ref,Lager\nA1,4', columnMap: { supplier_sku: 'ref', stock: 'LAGER' } })
  assert.deepEqual(mapped.rows, [{ supplier_sku: 'A1', stock: 4 }])
})

test('a supplier file that is unclear is refused, not guessed', async () => {
  assert.match((await fileAdapter.read({ file: 'EAN,Name\n5000000000011,x' })).errors[0].message, /stock column/)
  assert.match((await fileAdapter.read({ file: 'EAN,Stock\n5000000000011,Yes' })).errors[0].message, /not a stock amount/)
  assert.match((await fileAdapter.read({ file: 'EAN,Stock\n5.03E+12,4' })).errors[0].message, /not a barcode/)
})

test('product rows need a real key, known columns and no repeats', () => {
  const { rows, errors } = validateProductCsv('barcode,sku,price_gbp,option:Size,spec:Wheel Size,image_urls,shipping_class\n5000000000011,A,"1,299.00",M,29,https://a.test/1.jpg|https://a.test/2.jpg,bike_freight')
  assert.deepEqual(errors, [])
  assert.deepEqual(JSON.parse(JSON.stringify(toImportRow(rows[0]))), {
    row: 2, barcode: '5000000000011', sku: 'A', price: 1299, options: { size: 'M' }, specs: { 'Wheel Size': '29' },
    images: ['https://a.test/1.jpg', 'https://a.test/2.jpg'], shipping_class: 'bike_freight',
  })
  const fields = (csv) => validateProductCsv(csv).errors.map((e) => e.field)
  assert.deepEqual(fields('name,price_gbp\nTyre,4'), ['file'])
  assert.deepEqual(fields('sku,cost\nA,4'), ['cost'])
  assert.deepEqual(fields('sku,barcode\nA,\nA,'), ['sku'])
  assert.deepEqual(fields('supplier_sku\nX1'), ['supplier'])
  // A code with no VAT rate would stop the product being sold
  assert.deepEqual(fields('sku,tax_class\nA,zero_rated'), ['tax_class'])
  assert.deepEqual(fields('sku,tax_class\nA,zero_rated_0'), [])
})
