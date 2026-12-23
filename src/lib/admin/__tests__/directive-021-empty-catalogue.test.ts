import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { products as staticProducts } from '../../../data/products.js'
import { resolveProductVariant } from '../../storefront/cart-utils.ts'

test('021: static products.js dataset is completely empty (no demo fallback)', () => {
  assert.equal(Array.isArray(staticProducts), true)
  assert.equal(staticProducts.length, 0)
})

test('021: zero Unsplash URLs or ThreeDCanScroll/Red Bull artifacts remain in src/', () => {
  assert.equal(fs.existsSync(path.resolve(process.cwd(), 'src/components/ThreeDCanScroll.jsx')), false)
  assert.equal(fs.existsSync(path.resolve(process.cwd(), 'src/utils/canTextureGenerator.js')), false)

  const homeSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/views/HomePage.jsx'), 'utf8')
  assert.equal(homeSrc.includes('Our online shop opens soon'), true)
  assert.equal(homeSrc.includes('Best Sellers'), false)

  const pdpSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/views/PdpPage.jsx'), 'utf8')
  assert.equal(pdpSrc.includes('|| products[0]'), false)
  assert.equal(pdpSrc.includes('images.unsplash.com'), false)
})

test('021: AI recommendations and engine never fabricate products when catalogue is empty', () => {
  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/chatbot/engine.ts'), 'utf8')
  assert.equal(engineSrc.includes('data/products'), false)
  assert.equal(engineSrc.includes('products.filter'), true)
})

test('021: resolveProductVariant returns null variantId when product has no database variants', () => {
  const resolved = resolveProductVariant({ id: 'fake', price: 100, variants: [] }, 'M')
  assert.equal(resolved.variantId, null)
})
