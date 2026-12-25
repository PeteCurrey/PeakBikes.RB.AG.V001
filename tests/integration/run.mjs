/** Builds the site against local stand-ins and runs the purchase, booking and content tests. Needs no keys. */
import { spawn, spawnSync } from 'node:child_process'
import { localEnv as env } from '../support/env.mjs'

if (!process.argv.includes('--no-build')) {
  const { status } = spawnSync('npx', ['next', 'build'], { stdio: 'inherit', env })
  if (status !== 0) process.exit(status ?? 1)
}

/** The suites share the build but not ports or data, so they run together and print when they finish. */
const suites = [['--test', 'tests/integration/buying.test.mjs'], ['--test', 'tests/integration/workshop.test.mjs'], ['--test', 'tests/integration/claims.test.mjs'],
  ['--test', 'tests/integration/shop.test.mjs'], ['--test', 'tests/integration/search.test.mjs'],
  ['--test', '--test-name-pattern=readable.*half 1', 'tests/integration/design.test.mjs'], ['--test', '--test-name-pattern=readable.*half 2', 'tests/integration/design.test.mjs'], ['--test', '--test-skip-pattern=readable', 'tests/integration/design.test.mjs'], ['tests/integration/browser.mjs']]
const results = await Promise.all(suites.map((args, slot) => new Promise((resolve) => {
  const child = spawn(process.execPath, args, { env: { ...env, TEST_SLOT: String(slot) } })
  let output = ''
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { output += chunk })
  child.on('exit', (code) => {
    console.log(`\n=== ${args.at(-1)}: ${code === 0 ? 'passed' : 'FAILED'}\n${output}`)
    resolve(code ?? 1)
  })
})))
process.exit(results.some((code) => code !== 0) ? 1 : 0)
