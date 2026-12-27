import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { UNPROVEN_CLAIMS, isUnconfirmedWork, provenItems, provenText } from '../../src/config/claims.ts'
import { MOBILE_POSTCODES, isMobileServiceLive, isPublicBrand } from '../../src/config/facts.ts'
import { isVatRegistered, LEGAL_CATEGORIES } from '../../src/config/legal.ts'
import { LEGAL_POLICIES, RENAMED_POLICIES, getLegalPolicy } from '../../src/lib/legal/legal-content-registry.ts'
import { processChatTurn } from '../../src/lib/chatbot/engine.ts'
import { DEFAULT_CHATBOT_SETTINGS } from '../../src/lib/chatbot/schema.ts'

/** The one place that names these, to tell customers we do not offer them. */
const ALLOWED = {
  'src/lib/chatbot/engine.ts': [/cycle[\s-]to[\s-]work/i, /novuna|klarna|paypal/i],
  'src/lib/chatbot/claude.ts': [/cycle[\s-]to[\s-]work/i],
}

function customerFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return /^(admin|\(admin\)|__tests__)$/.test(entry.name) ? [] : customerFiles(path)
    return /\.(tsx?|jsx?|css)$/.test(entry.name) && path !== join('src', 'config', 'claims.ts') ? [path] : []
  })
}

test('no customer-facing source file makes a claim that Pete has not proved', () => {
  const found = []
  for (const file of customerFiles('src')) {
    const lines = readFileSync(file, 'utf8').split('\n')
    lines.forEach((line, i) => {
      for (const claim of UNPROVEN_CLAIMS) {
        const allowed = (ALLOWED[file] ?? []).some((a) => String(a) === String(claim))
        if (!allowed && claim.test(line)) found.push(`${file}:${i + 1} ${claim} ${line.trim().slice(0, 90)}`)
      }
    })
  }
  assert.deepEqual(found, [])
})

test('text saved in the database is left out when it holds an unproven claim', () => {
  assert.equal(provenText('Built by Cytech mechanics', 'Built here'), 'Built here')
  assert.equal(provenText('Chain cleaned'), 'Chain cleaned')
  assert.deepEqual(provenItems(['Brakes adjusted', 'EP801 firmware update']), ['Brakes adjusted'])
  for (const job of ['Full fork service', 'Full rear shock service', 'Motor diagnostic assessment', 'Battery health assessment',
    'Firmware update', 'Electrical fault diagnosis', 'Motor removal / installation', 'E-bike wiring inspection', 'Full bike fit assessment']) {
    assert.equal(isUnconfirmedWork(job), true, job)
  }
  for (const job of ['Brake pad replacement', 'Fork lower-leg service', 'General Mechanical Diagnostics', 'Boxed bike assembly']) {
    assert.equal(isUnconfirmedWork(job), false, job)
  }
})

test('facts nobody has confirmed stay switched off', () => {
  assert.equal(isVatRegistered(), false)
  assert.equal(isPublicBrand('Shimano'), true)
  assert.equal(isPublicBrand('SRAM'), false)
  assert.equal(MOBILE_POSTCODES.includes('S44'), false)
  const before = process.env.MOBILE_SERVICE_LIVE
  delete process.env.MOBILE_SERVICE_LIVE
  assert.equal(isMobileServiceLive(), false)
  if (before !== undefined) process.env.MOBILE_SERVICE_LIVE = before
})

test('every policy is listed once and every link between policies works', () => {
  assert.deepEqual(LEGAL_CATEGORIES.flatMap((c) => c.policySlugs).sort(), Object.keys(LEGAL_POLICIES).sort())
  for (const policy of Object.values(LEGAL_POLICIES)) {
    for (const slug of policy.relatedSlugs) assert.ok(LEGAL_POLICIES[slug], `${policy.slug} links to ${slug}`)
    assert.doesNotMatch(JSON.stringify(policy), /pending|@|Ltd/i, policy.slug)
  }
  for (const target of Object.values(RENAMED_POLICIES)) assert.ok(getLegalPolicy(target))
  assert.equal(getLegalPolicy('finance-cycle-to-work'), null)
  assert.equal(getLegalPolicy('constructor'), null)
})

test('the assistant does not call itself AI', () => {
  assert.doesNotMatch(JSON.stringify([DEFAULT_CHATBOT_SETTINGS.roleTitle, DEFAULT_CHATBOT_SETTINGS.welcomeMessage]), /\bAI\b/)
})

test('asked about finance or Cycle to Work, the assistant says we do not offer it', async () => {
  for (const message of ['Do you do 0% finance?', 'Can I use Cycle to Work?', 'Do you take Klarna?']) {
    const { reply } = await processChatTurn({ message, products: [], settings: DEFAULT_CHATBOT_SETTINGS })
    assert.match(reply, /don't offer finance/, message)
  }
})
