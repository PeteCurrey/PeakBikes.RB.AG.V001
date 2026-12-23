/** Loaded into the server under test: sends Stripe and Resend calls to the stand-ins and blocks everything else. */
import http from 'node:http'
import https from 'node:https'
import { syncBuiltinESMExports } from 'node:module'

https.request = (options, callback) => {
  const host = options.host ?? options.hostname
  if (host !== 'api.stripe.com') throw new Error(`Blocked outside request to ${host}`)
  return http.request({ ...options, host: '127.0.0.1', hostname: '127.0.0.1', port: 54398, agent: undefined, protocol: 'http:' }, callback)
}
syncBuiltinESMExports()

const realFetch = globalThis.fetch
globalThis.fetch = (input, init) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url)
  if (url.hostname === 'api.resend.com') return realFetch(`http://127.0.0.1:54398${url.pathname}`, init)
  if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') throw new Error(`Blocked outside request to ${url.hostname}`)
  return realFetch(input, init)
}
