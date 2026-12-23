/** Loaded into the server under test: sends Stripe and Resend calls to the stand-ins and blocks everything else. */
import http from 'node:http'
import https from 'node:https'
import { syncBuiltinESMExports } from 'node:module'
import { PROVIDERS_PORT, SUPABASE_PORT } from './ports.mjs'

https.request = (options, callback) => {
  const host = options.host ?? options.hostname
  if (host !== 'api.stripe.com') throw new Error(`Blocked outside request to ${host}`)
  return http.request({ ...options, host: '127.0.0.1', hostname: '127.0.0.1', port: PROVIDERS_PORT, agent: undefined, protocol: 'http:' }, callback)
}
syncBuiltinESMExports()

const realFetch = globalThis.fetch
globalThis.fetch = (input, init) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url)
  if (url.hostname === 'api.resend.com') return realFetch(`http://127.0.0.1:${PROVIDERS_PORT}${url.pathname}`, init)
  if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') throw new Error(`Blocked outside request to ${url.hostname}`)
  if (url.port === '54399' && SUPABASE_PORT !== 54399) {
    url.port = String(SUPABASE_PORT)
    return realFetch(input instanceof Request ? new Request(url, input) : url, init)
  }
  return realFetch(input, init)
}
