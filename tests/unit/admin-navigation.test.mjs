import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ADMIN_NAVIGATION, QUICK_CREATE_ITEMS } from '../../src/lib/admin/navigation.ts'

test('every link in the staff menu opens a page that exists', () => {
  const links = [...ADMIN_NAVIGATION.flatMap((group) => group.items), ...QUICK_CREATE_ITEMS].map((item) => item.href.split('?')[0])
  assert.ok(links.length > 30)
  assert.deepEqual(links.filter((href) => !fs.existsSync(`src/app/(admin)/admin/(protected)${href.replace('/admin', '')}/page.tsx`)), [])
})
