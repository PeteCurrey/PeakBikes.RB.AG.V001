/** The storefront and admin share one palette in tailwind.config.js. These rules keep it that way. */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import config from '../../tailwind.config.js'

const colours = config.theme.extend.colors
const files = fs.readdirSync('src', { recursive: true }).map((f) => path.join('src', f))
  .filter((f) => /\.(tsx|jsx|css)$/.test(f)).map((f) => [f, fs.readFileSync(f, 'utf8')])
const offences = (rule, skip = () => false) => files.filter(([f]) => !skip(f)).flatMap(([f, text]) => [...text.matchAll(rule)].map((m) => `${f}: ${m[0]}`))

const channel = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const luminance = (hex) => [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a, b) => {
  const [dark, light] = [luminance(colours[a]), luminance(colours[b])].sort((x, y) => x - y)
  return (light + 0.05) / (dark + 0.05)
}

test('components use palette names, never raw colours', () => {
  assert.deepEqual(offences(/-\[#[0-9a-fA-F]{3,8}\]/g), [])
})

test('the old colour names are gone', () => {
  assert.deepEqual(offences(/\b(?:bg|text|border|ring|from|via|to|fill|accent|divide)-(?:pb|av|rb)-[a-z-]+/g), [])
})

test('ALKOTA orange stays on brand pages and links to them', () => {
  const allowed = /components\/brands\/|views\/BrandsPage|views\/PdpPage|admin/
  assert.deepEqual(offences(/\b(?:bg|text|border)-alkota\b/g, (f) => allowed.test(f)), [])
})

test('no text is smaller than 12px', () => {
  assert.deepEqual(offences(/text-\[(?:[0-9]|1[01])(?:\.\d+)?px\]/g), [])
})

test('every font weight is one Tailwind knows', () => {
  assert.deepEqual(offences(/\bfont-[1-9]00\b/g), [])
})

test('text colours meet WCAG AA on the surfaces they are used on', () => {
  for (const surface of ['page', 'surface', 'sunken']) {
    for (const text of ['ink', 'body', 'muted', 'brand', 'success', 'alkota-dark']) {
      assert.ok(contrast(text, surface) >= 4.5, `${text} on ${surface}: ${contrast(text, surface).toFixed(2)}`)
    }
    assert.ok(contrast('line-strong', surface) >= 3, `line-strong on ${surface}`)
  }
  for (const text of ['on-dark', 'on-dark-soft', 'brand-light']) assert.ok(contrast(text, 'night') >= 4.5, `${text} on night`)
  for (const fill of ['brand', 'brand-dark', 'alkota-dark']) assert.ok(contrast('surface', fill) >= 4.5, `white on ${fill}`)
})
