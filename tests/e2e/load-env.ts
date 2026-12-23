import fs from 'node:fs'
import path from 'node:path'
import { assertNotProduction } from '../../scripts/guard-production.mjs'

/** Reads .env.local for tests that create and delete records. Throws if it points at production. */
export function loadEnv(): Record<string, string> {
  const envPath = path.join(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) return {}
  const env = Object.fromEntries(
    fs
      .readFileSync(envPath, 'utf8')
      .split('\n')
      .filter((l) => l && !l.startsWith('#') && l.includes('='))
      .map((l) => {
        const i = l.indexOf('=')
        return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
      })
  )
  assertNotProduction(env, 'run browser tests')
  return env
}
