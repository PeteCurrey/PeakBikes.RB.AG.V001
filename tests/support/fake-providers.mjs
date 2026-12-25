/** Stand-ins for Stripe and Resend. They check the shape of requests; they are not the real services. */
import { PROVIDERS_PORT } from './ports.mjs'
import http from 'node:http'

export async function startFakeProviders() {
  const state = { sessions: new Map(), refunds: [], emails: [], failStripe: false, failReader: false, tillPayments: [], failEmail: false, byKey: new Map() }
  const server = http.createServer(async (req, res) => {
    let raw = ''
    for await (const chunk of req) raw += chunk
    const reply = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)) }
    const path = req.url.split('?')[0]

    if (path === '/emails') {
      if (state.failEmail) return reply(500, { message: 'down' })
      const key = req.headers['idempotency-key']
      if (!state.byKey.has(key)) { state.byKey.set(key, true); state.emails.push(JSON.parse(raw)) }
      return reply(200, { id: `email_${state.emails.length}` })
    }
    if (state.failStripe) return reply(400, { error: { type: 'invalid_request_error', message: 'Stripe is down' } })

    const form = new URLSearchParams(raw)
    const bad = (message) => reply(400, { error: { type: 'invalid_request_error', message } })
    if (req.method === 'POST' && path === '/v1/checkout/sessions') {
      const key = req.headers['idempotency-key']
      if (state.byKey.has(key)) return reply(200, state.byKey.get(key))
      if (form.get('ui_mode') !== 'embedded_page') return bad(`Invalid ui_mode ${form.get('ui_mode')}`)
      const minutes = (Number(form.get('expires_at')) - Date.now() / 1000) / 60
      if (minutes < 30 || minutes > 1440) return bad('expires_at must be 30 minutes to 24 hours away')
      let total = 0
      for (let i = 0; form.has(`line_items[${i}][quantity]`); i++) {
        total += Number(form.get(`line_items[${i}][quantity]`)) * Number(form.get(`line_items[${i}][price_data][unit_amount]`))
      }
      if (total < 30) return bad('Amount too small')
      const id = `cs_test_${state.sessions.size + 1}`
      const session = {
        id, object: 'checkout.session', status: 'open', payment_status: 'unpaid', amount_total: total,
        client_secret: `${id}_secret_x`, client_reference_id: form.get('client_reference_id'),
        metadata: { order_id: form.get('metadata[order_id]'), order_number: form.get('metadata[order_number]') },
        payment_intent: null, customer_details: { email: form.get('customer_email') }, expires_at: Number(form.get('expires_at')),
      }
      state.sessions.set(id, session)
      state.byKey.set(key, session)
      return reply(200, session)
    }
    const m = path.match(/^\/v1\/checkout\/sessions\/(\w+)(\/expire)?$/)
    if (m) {
      const session = state.sessions.get(m[1])
      if (!session) return bad('No such session')
      if (m[2]) {
        if (session.status !== 'open') return bad('Session is not open')
        session.status = 'expired'
      }
      return reply(200, session)
    }
    if (req.method === 'POST' && path === '/v1/refunds') {
      const refund = { id: `re_${state.refunds.length + 1}`, object: 'refund', status: 'succeeded', amount: Number(form.get('amount')), payment_intent: form.get('payment_intent') }
      state.refunds.push(refund)
      return reply(200, refund)
    }
    // The till: a card payment, sent to a reader or cancelled
    if (req.method === 'POST' && path === '/v1/payment_intents') {
      const intent = { id: `pi_till_${state.tillPayments.length + 1}`, object: 'payment_intent', status: 'requires_payment_method', amount: Number(form.get('amount')), metadata: { order_id: form.get('metadata[order_id]') } }
      state.tillPayments.push(intent)
      return reply(200, intent)
    }
    const cancelled = path.match(/^\/v1\/payment_intents\/(\w+)\/cancel$/)
    if (cancelled) {
      const intent = state.tillPayments.find((p) => p.id === cancelled[1])
      intent.status = 'canceled'
      return reply(200, intent)
    }
    if (/^\/v1\/terminal\/readers\/\w+\/process_payment_intent$/.test(path)) {
      if (state.failReader) return bad('Reader is offline')
      return reply(200, { id: 'tmr_1', object: 'terminal.reader', action: { status: 'in_progress' } })
    }
    return bad(`Unsupported ${req.method} ${path}`)
  })
  await new Promise((resolve) => server.listen(PROVIDERS_PORT, '127.0.0.1', resolve))
  return { server, state }
}
