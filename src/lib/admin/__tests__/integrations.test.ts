import test from 'node:test'
import assert from 'node:assert/strict'
import { checkRequiredEnvVars } from '../integrations.ts'
import { SYSTEM_ROLES, hasPermission } from '../permissions.ts'

test('1. checkRequiredEnvVars identifies missing credentials without exposing values', () => {
  const res = checkRequiredEnvVars(['NON_EXISTENT_TEST_SECRET_KEY'])
  assert.equal(res.configured, false)
  assert.deepEqual(res.missing, ['NON_EXISTENT_TEST_SECRET_KEY'])

  const empty = checkRequiredEnvVars([])
  assert.equal(empty.configured, true)
  assert.deepEqual(empty.missing, [])
})

test('2. Integration & webhook management restricted to settings:read / settings:manage', () => {
  assert.equal(hasPermission(SYSTEM_ROLES.owner.permissions, 'settings:manage'), true)
  assert.equal(hasPermission(SYSTEM_ROLES.store_manager.permissions, 'settings:read'), true)
  assert.equal(hasPermission(SYSTEM_ROLES.store_manager.permissions, 'settings:manage'), false)
  assert.equal(hasPermission(SYSTEM_ROLES.marketing_seo_manager.permissions, 'settings:manage'), false)
})
