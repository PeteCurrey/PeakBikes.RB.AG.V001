/**
 * A small stand-in for Supabase's HTTP API over the in-memory database. It supports only the
 * queries this app makes and fails loudly on anything else. It runs as the database owner, so
 * it does NOT test row-level security.
 */
import { SUPABASE_PORT } from './ports.mjs'
import http from 'node:http'

const id = (s) => {
  if (!/^[a-z_][a-z0-9_]*$/i.test(s)) throw new Error(`Bad identifier: ${s}`)
  return `"${s}"`
}

function splitTop(text) {
  const parts = []
  let depth = 0
  let current = ''
  for (const c of text) {
    if (c === '(') depth += 1
    if (c === ')') depth -= 1
    if (c === ',' && depth === 0) { parts.push(current); current = '' } else current += c
  }
  return [...parts, current].map((p) => p.trim()).filter(Boolean)
}

async function readBody(req) {
  let raw = ''
  for await (const chunk of req) raw += chunk
  return raw
}

export async function startFakeSupabase(db, users) {
  const fks = (await db.query(`
    select c.conname name, c.conrelid::regclass::text src, c.confrelid::regclass::text dst,
      (select attname from pg_attribute where attrelid=c.conrelid and attnum=c.conkey[1]) col,
      (select attname from pg_attribute where attrelid=c.confrelid and attnum=c.confkey[1]) ref
    from pg_constraint c where contype='f' and connamespace='public'::regnamespace`)).rows

  async function embed(rows, table, select) {
    const plain = []
    const nested = []
    for (const part of splitTop(select || '*')) {
      const m = part.match(/^([\w]+)(?:!(\w+))?\s*\(([\s\S]*)\)$/)
      if (m) nested.push({ table: m[1], hint: m[2], select: m[3] })
      else plain.push(part)
    }
    for (const n of nested) {
      const link = fks.find((f) => (!n.hint || f.name === n.hint) &&
        ((f.src === table && f.dst === n.table) || (f.dst === table && f.src === n.table)))
      if (!link) throw new Error(`No relationship ${table} -> ${n.table}`)
      const toOne = link.src === table && link.dst === n.table
      for (const row of rows) {
        const [theirs, mine] = toOne ? [link.ref, link.col] : [link.col, link.ref]
        const found = (await db.query(
          `select to_jsonb(t) r from public.${id(n.table)} t where ${id(theirs)} = $1`, [row[mine]])).rows.map((x) => x.r)
        const shaped = await embed(found, n.table, n.select)
        row[`__${n.table}`] = toOne ? (shaped[0] ?? null) : shaped
      }
    }
    return rows.map((row) => {
      const out = plain.includes('*') ? Object.fromEntries(Object.entries(row).filter(([k]) => !k.startsWith('__'))) : {}
      for (const col of plain) {
        if (col === '*') continue
        if (!(col in row)) throw new Error(`Unknown column ${table}.${col}`)
        out[col] = row[col]
      }
      for (const n of nested) out[n.table] = row[`__${n.table}`]
      return out
    })
  }

  function where(params, args) {
    const ops = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' }
    const clauses = []
    for (const [key, raw] of params) {
      if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(key)) continue
      const not = raw.startsWith('not.')
      const value = not ? raw.slice(4) : raw
      const dot = value.indexOf('.')
      const op = value.slice(0, dot)
      const operand = value.slice(dot + 1)
      let sql
      if (op === 'is') sql = `${id(key)} is ${['null', 'true', 'false'].includes(operand) ? operand : 'null'}`
      else if (op === 'in') {
        args.push(operand.slice(1, -1).split(',').map((v) => v.replace(/^"|"$/g, '')))
        sql = `${id(key)}::text = any($${args.length}::text[])`
      } else if (ops[op]) { args.push(operand); sql = `${id(key)} ${ops[op]} $${args.length}` }
      else throw new Error(`Unsupported filter ${key}=${raw}`)
      clauses.push(not ? `not (${sql})` : sql)
    }
    return clauses.length ? ` where ${clauses.join(' and ')}` : ''
  }

  async function handle(req, url, raw) {
    if (url.pathname.startsWith('/auth/v1/')) {
      const token = req.headers.authorization?.replace('Bearer ', '')
      const user = users.get(token)
      return user ? [200, user] : [401, { code: 401, msg: 'Not signed in' }]
    }
    const body = raw ? JSON.parse(raw) : undefined
    const rpc = url.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1]
    if (rpc) {
      const { rows: [fn] } = await db.query(
        `select p.proretset, t.typtype, t.typname from pg_proc p join pg_type t on t.oid=p.prorettype
         where p.proname=$1 and p.pronamespace='public'::regnamespace`, [rpc])
      if (!fn) return [404, { code: 'PGRST202', message: `No function ${rpc}` }]
      const names = Object.keys(body ?? {})
      const call = `public.${id(rpc)}(${names.map((n, i) => `${id(n)} => $${i + 1}`).join(', ')})`
      const args = names.map((n) => (body[n] !== null && typeof body[n] === 'object' ? JSON.stringify(body[n]) : body[n]))
      if (fn.proretset) return [200, (await db.query(`select to_jsonb(t) r from ${call} t`, args)).rows.map((x) => x.r)]
      if (fn.typname === 'void') { await db.query(`select ${call}`, args); return [204] }
      return [200, (await db.query(`select to_jsonb(${call}) r`, args)).rows[0].r]
    }

    const table = url.pathname.match(/^\/rest\/v1\/(\w+)$/)?.[1]
    if (!table) throw new Error(`Unsupported path ${url.pathname}`)
    const params = [...url.searchParams]
    const prefer = req.headers.prefer ?? ''
    const args = []
    let rows
    if (req.method === 'GET' || req.method === 'HEAD') {
      let sql = `select to_jsonb(t) r from public.${id(table)} t${where(params, args)}`
      const order = url.searchParams.get('order')
      if (order) sql += ` order by ${order.split(',').map((o) => { const [c, d] = o.split('.'); return `${id(c)} ${d === 'desc' ? 'desc' : 'asc'}` }).join(', ')}`
      if (url.searchParams.get('limit')) sql += ` limit ${Number(url.searchParams.get('limit'))}`
      rows = (await db.query(sql, args)).rows.map((x) => x.r)
    } else if (req.method === 'POST') {
      const list = Array.isArray(body) ? body : [body]
      const cols = [...new Set(list.flatMap(Object.keys))]
      const names = cols.map(id).join(', ')
      let sql = `insert into public.${id(table)} as t (${names}) select ${names} from jsonb_populate_recordset(null::public.${id(table)}, $1)`
      const conflict = url.searchParams.get('on_conflict')
      if (conflict) {
        const target = conflict.split(',').map(id).join(', ')
        sql += prefer.includes('merge-duplicates')
          ? ` on conflict (${target}) do update set ${cols.map((c) => `${id(c)} = excluded.${id(c)}`).join(', ')}`
          : ` on conflict (${target}) do nothing`
      }
      rows = (await db.query(`${sql} returning to_jsonb(t) r`, [JSON.stringify(list)])).rows.map((x) => x.r)
    } else if (req.method === 'PATCH') {
      args.push(JSON.stringify(body))
      const set = Object.keys(body).map((c) => `${id(c)} = (jsonb_populate_record(null::public.${id(table)}, $1)).${id(c)}`)
      rows = (await db.query(`update public.${id(table)} t set ${set.join(', ')}${where(params, args)} returning to_jsonb(t) r`, args)).rows.map((x) => x.r)
    } else if (req.method === 'DELETE') {
      const filter = where(params, args)
      if (!filter) throw new Error(`DELETE on ${table} without a filter`)
      rows = (await db.query(`delete from public.${id(table)} t${filter} returning to_jsonb(t) r`, args)).rows.map((x) => x.r)
    } else throw new Error(`Unsupported ${req.method} ${table}`)

    if (req.method !== 'GET' && !prefer.includes('return=representation')) return [req.method === 'POST' ? 201 : 204]
    const shaped = await embed(rows, table, url.searchParams.get('select') ?? '*')
    if ((req.headers.accept ?? '').includes('vnd.pgrst.object')) {
      if (shaped.length !== 1) {
        return [406, { code: 'PGRST116', message: 'Cannot coerce to a single object', details: `The result contains ${shaped.length} rows` }]
      }
      return [200, shaped[0]]
    }
    return [200, shaped]
  }

  const problems = []
  const server = http.createServer(async (req, res) => {
    const raw = await readBody(req)
    const url = new URL(req.url, 'http://local')
    let status, body
    try {
      ;[status, body] = await handle(req, url, raw)
    } catch (error) {
      status = 400
      body = { code: error.code ?? 'FAKE', message: error.message }
      if (!error.code) problems.push(`${req.method} ${url.pathname}: ${error.message}`)
    }
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(body === undefined ? undefined : JSON.stringify(body))
  })
  await new Promise((resolve) => server.listen(SUPABASE_PORT, '127.0.0.1', resolve))
  return { server, problems }
}
