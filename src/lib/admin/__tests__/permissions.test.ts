import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SYSTEM_ROLES,
  hasPermission,
  requiresMfaForRoles,
} from '../permissions.ts'
import { ADMIN_NAVIGATION } from '../navigation.ts'

test('all 8 system roles are defined', () => {
  const slugs = Object.keys(SYSTEM_ROLES)
  assert.equal(slugs.length, 8)
  assert.deepEqual(slugs.sort(), [
    'catalogue_manager',
    'customer_service_manager',
    'fulfilment_staff',
    'inventory_manager',
    'marketing_seo_manager',
    'owner',
    'read_only',
    'store_manager',
  ])
})

test('marketing and catalogue roles cannot view costs or refund orders', () => {
  const marketing = SYSTEM_ROLES.marketing_seo_manager.permissions
  const catalogue = SYSTEM_ROLES.catalogue_manager.permissions

  assert.equal(hasPermission(marketing, 'products:write'), true)
  assert.equal(hasPermission(marketing, 'seo:write'), true)
  assert.equal(hasPermission(marketing, 'products:cost_read'), false)
  assert.equal(hasPermission(marketing, 'products:cost_write'), false)
  assert.equal(hasPermission(marketing, 'orders:refund'), false)

  assert.equal(hasPermission(catalogue, 'products:write'), true)
  assert.equal(hasPermission(catalogue, 'products:cost_read'), false)
  assert.equal(hasPermission(catalogue, 'orders:refund'), false)
})

test('mandatory MFA (aal2) policy applies to the 4 privileged roles and respects overrides', () => {
  assert.equal(requiresMfaForRoles(['owner']), true)
  assert.equal(requiresMfaForRoles(['store_manager']), true)
  assert.equal(requiresMfaForRoles(['inventory_manager']), true)
  assert.equal(requiresMfaForRoles(['fulfilment_staff']), true)

  assert.equal(requiresMfaForRoles(['marketing_seo_manager']), false)
  assert.equal(requiresMfaForRoles(['catalogue_manager']), false)
  assert.equal(requiresMfaForRoles(['customer_service_manager']), false)
  assert.equal(requiresMfaForRoles(['read_only']), false)

  // Per-user override
  assert.equal(requiresMfaForRoles(['marketing_seo_manager'], true), true)
  assert.equal(requiresMfaForRoles(['owner'], false), false)
})

test('admin navigation includes all 8 required sections', () => {
  const sections = ADMIN_NAVIGATION.map((g) => g.section)
  assert.deepEqual(sections, [
    'OVERVIEW',
    'COMMERCE',
    'CUSTOMERS',
    'MERCHANDISING STUDIO',
    'WEBSITE',
    'GROWTH',
    'INTELLIGENCE',
    'CONFIGURATION',
  ])
})
