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
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  return Buffer.concat(chunks)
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
      const link = fks.find((f) => (!n.hint || n.hint === 'inner' || f.name === n.hint) &&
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

  /** One PostgREST condition, such as `eq.5` or `not.in.(a,b)`, as SQL. */
  function condition(column, raw, args) {
    const ops = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=', ilike: 'ilike' }
    const not = raw.startsWith('not.')
    const value = not ? raw.slice(4) : raw
    const dot = value.indexOf('.')
    const op = value.slice(0, dot)
    const operand = value.slice(dot + 1)
    let sql
    if (op === 'is') sql = `${column} is ${['null', 'true', 'false'].includes(operand) ? operand : 'null'}`
    else if (op === 'in') {
      args.push(operand.slice(1, -1).split(',').map((v) => v.replace(/^"|"$/g, '')))
      sql = `${column}::text = any($${args.length}::text[])`
    } else if (op === 'ov' || op === 'cs') {
      args.push(operand.slice(1, -1).split(',').map((v) => v.replace(/^"|"$/g, '')))
      sql = `${column}::text[] ${op === 'ov' ? '&&' : '@>'} $${args.length}::text[]`
    } else if (ops[op]) { args.push(op === 'ilike' ? operand.replaceAll('*', '%') : operand); sql = `${column} ${ops[op]} $${args.length}` }
    else throw new Error(`Unsupported filter ${column}=${raw}`)
    return not ? `not (${sql})` : sql
  }

  function where(params, args, table) {
    const clauses = []
    for (const [key, raw] of params) {
      if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(key)) continue
      if (key === 'or') {
        clauses.push(`(${splitTop(raw.slice(1, -1)).map((part) => {
          const dot = part.indexOf('.')
          return condition(id(part.slice(0, dot)), part.slice(dot + 1), args)
        }).join(' or ')})`)
      } else if (key.includes('.')) {
        // A filter on a joined table, as `products!inner ( … )` allows
        const [other, column] = key.split('.')
        const link = fks.find((f) => f.src === table && f.dst === other)
        if (!link) throw new Error(`No relationship ${table} -> ${other}`)
        clauses.push(`exists (select 1 from public.${id(other)} j where j.${id(link.ref)} = t.${id(link.col)} and ${condition(`j.${id(column)}`, raw, args)})`)
      } else clauses.push(condition(id(key), raw, args))
    }
    return clauses.length ? ` where ${clauses.join(' and ')}` : ''
  }

  async function handle(req, url, raw, bytes) {
    if (url.pathname.startsWith('/auth/v1/')) {
      const token = req.headers.authorization?.replace('Bearer ', '')
      const user = users.get(token)
      return user ? [200, user] : [401, { code: 401, msg: 'Not signed in' }]
    }
    if (url.pathname.startsWith('/storage/v1/object/')) {
      const path = decodeURIComponent(url.pathname.slice('/storage/v1/object/'.length))
      if (path.startsWith('sign/')) {
        const bucket = path.slice(5)
        return [200, JSON.parse(raw).paths.map((name) => (files.has(`${bucket}/${name}`)
          ? { path: name, error: null, signedURL: `/object/sign/${bucket}/${name}?token=local` } : { path: name, error: 'not_found', signedURL: null }))]
      }
      files.set(path, { type: req.headers['content-type'] ?? 'application/octet-stream', body: bytes })
      return [200, { Key: path, Id: path }]
    }
    const body = raw ? JSON.parse(raw) : undefined
    const rpc = url.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1]
    if (rpc) {
      const { rows: [fn] } = await db.query(
        `select p.proretset, p.proargmodes::text like '%t%' as has_columns, t.typtype, t.typname, (select jsonb_object_agg(a.name, a.type::regtype::text) from unnest(p.proargnames, p.proargtypes::oid[]) a(name, type) where a.name is not null) types from pg_proc p join pg_type t on t.oid=p.prorettype
         where p.proname=$1 and p.pronamespace='public'::regnamespace`, [rpc])
      if (!fn) return [404, { code: 'PGRST202', message: `No function ${rpc}` }]
      const names = Object.keys(body ?? {})
      const call = `public.${id(rpc)}(${names.map((n, i) => `${id(n)} => $${i + 1}`).join(', ')})`
      const args = names.map((n) => (body[n] !== null && typeof body[n] === 'object' && !fn.types?.[n]?.endsWith('[]') ? JSON.stringify(body[n]) : body[n]))
      if (fn.proretset) return [200, (await db.query(`select to_jsonb(t) r from ${fn.has_columns ? `(select * from ${call})` : call} t`, args)).rows.map((x) => x.r)]
      if (fn.typname === 'void') { await db.query(`select ${call}`, args); return [204] }
      return [200, (await db.query(`select to_jsonb(${call}) r`, args)).rows[0].r]
    }

    const table = url.pathname.match(/^\/rest\/v1\/(\w+)$/)?.[1]
    if (!table) throw new Error(`Unsupported path ${url.pathname}`)
    const params = [...url.searchParams]
    const prefer = req.headers.prefer ?? ''
    const args = []
    let rows
    let headers
    if (req.method === 'GET' || req.method === 'HEAD') {
      let sql = `select to_jsonb(t) r from public.${id(table)} t${where(params, args, table)}`
      const order = url.searchParams.get('order')
      if (order) sql += ` order by ${order.split(',').map((o) => { const [c, d] = o.split('.'); return `${id(c)} ${d === 'desc' ? 'desc' : 'asc'}` }).join(', ')}`
      if (url.searchParams.get('limit')) sql += ` limit ${Number(url.searchParams.get('limit'))}`
      if (url.searchParams.get('offset')) sql += ` offset ${Number(url.searchParams.get('offset'))}`
      rows = (await db.query(sql, args)).rows.map((x) => x.r)
      if (prefer.includes('count=')) {
        const counted = []
        const { rows: [{ n }] } = await db.query(`select count(*)::int n from public.${id(table)} t${where(params, counted, table)}`, counted)
        headers = { 'Content-Range': `${rows.length ? `0-${rows.length - 1}` : '*'}/${n}` }
      }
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
      rows = (await db.query(`update public.${id(table)} t set ${set.join(', ')}${where(params, args, table)} returning to_jsonb(t) r`, args)).rows.map((x) => x.r)
    } else if (req.method === 'DELETE') {
      const filter = where(params, args, table)
      if (!filter) throw new Error(`DELETE on ${table} without a filter`)
      rows = (await db.query(`delete from public.${id(table)} t${filter} returning to_jsonb(t) r`, args)).rows.map((x) => x.r)
    } else throw new Error(`Unsupported ${req.method} ${table}`)

    if (!['GET', 'HEAD'].includes(req.method) && !prefer.includes('return=representation')) return [req.method === 'POST' ? 201 : 204]
    const shaped = await embed(rows, table, url.searchParams.get('select') ?? '*')
    if ((req.headers.accept ?? '').includes('vnd.pgrst.object')) {
      if (shaped.length !== 1) {
        return [406, { code: 'PGRST116', message: 'Cannot coerce to a single object', details: `The result contains ${shaped.length} rows` }]
      }
      return [200, shaped[0]]
    }
    return [200, shaped, headers]
  }

  const files = new Map()
  const problems = []
  const server = http.createServer(async (req, res) => {
    const bytes = await readBody(req)
    const raw = bytes.toString()
    const url = new URL(req.url, 'http://local')
    const publicFile = files.get(decodeURIComponent(url.pathname.replace('/storage/v1/object/public/', '')))
    if (req.method === 'GET' && publicFile) {
      res.writeHead(200, { 'Content-Type': publicFile.type })
      res.end(publicFile.body)
      return
    }
    let status, body, headers
    try {
      ; [status, body, headers] = await handle(req, url, raw, bytes)
    } catch (error) {
      status = 400
      body = { code: error.code ?? 'FAKE', message: error.message }
      // 42P01 and 42703: a table or column that does not exist
      if (!error.code || ['42P01', '42703'].includes(error.code)) problems.push(`${req.method} ${url.pathname}: ${error.message}`)
    }
    res.writeHead(status, { 'Content-Type': 'application/json', ...headers })
    res.end(body === undefined ? undefined : JSON.stringify(body))
  })
  await new Promise((resolve) => server.listen(SUPABASE_PORT, '127.0.0.1', resolve))
  return { server, problems, files }
}
