/**
 * Every table and column the code names must exist. Supabase returns an error for a wrong name
 * and does not throw, so a mistake here fails without anyone noticing.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { createTestDatabase } from '../support/database.mjs'

const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => {
  const p = path.join(dir, f.name)
  if (f.isDirectory()) return f.name === '__tests__' ? [] : files(p)
  return /\.tsx?$/.test(f.name) ? [p] : []
})
const text = (node) => (node && ts.isStringLiteralLike(node) ? node.text : null)
const FILTERS = new Set(['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'is', 'like', 'ilike', 'contains', 'overlaps', 'not', 'order'])
const WRITES = new Set(['insert', 'update', 'upsert'])

/** Splits "a, b:c, d(e, f)" at the commas that are not inside brackets. */
function split(list) {
  const parts = ['']
  let depth = 0
  for (const c of list) {
    if (c === '(') depth++
    if (c === ')') depth--
    if (c === ',' && depth === 0) parts.push('')
    else parts[parts.length - 1] += c
  }
  return parts.map((p) => p.trim()).filter(Boolean)
}

test('every table and column named in the code exists', async () => {
  const db = await createTestDatabase()
  const { rows } = await db.query(`select table_name t, column_name c from information_schema.columns where table_schema = 'public'`)
  const { rows: links } = await db.query(`select conname n, confrelid::regclass::text t from pg_constraint where contype = 'f'`)
  const { rows: calls } = await db.query(`select proname n, coalesce(proargnames, '{}') a from pg_proc where pronamespace = 'public'::regnamespace`)
  const tables = new Map()
  for (const { t, c } of rows) tables.set(t, (tables.get(t) ?? new Set()).add(c))
  const linkTo = new Map(links.map((l) => [l.n, l.t.replace('public.', '')]))
  const functions = new Map(calls.map((f) => [f.n, f.a]))
  const wrong = []

  const column = (table, name, at) => {
    const plain = name.split('::')[0].split('->')[0].trim()
    if (plain && plain !== '*' && !plain.includes('.') && !tables.get(table).has(plain)) wrong.push(`${at}: ${table}.${plain}`)
  }
  const select = (table, list, at) => {
    for (const part of split(list)) {
      const nested = /^([^(]+)\((.*)\)$/s.exec(part)
      if (!nested) { column(table, part.split(/:(?!:)/).length > 1 && !part.includes('::') ? part.split(':').pop() : part, at); continue }
      const [name, ...hints] = nested[1].split(':').pop().trim().split('!')
      if (name === 'count') continue
      const own = tables.has(name) ? name : hints.map((h) => linkTo.get(h)).find(Boolean) ?? linkTo.get(`${table}_${name}_fkey`)
      if (!own) wrong.push(`${at}: ${table} has no link called ${name}`)
      else select(own, nested[2], at)
    }
  }

  let checked = 0
  for (const file of files('src')) {
    const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    const visit = (node) => {
      if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
        const at = `${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`
        const method = node.expression.name.text
        const [first, second] = node.arguments
        if (method === 'rpc' && text(first)) {
          const args = functions.get(text(first))
          if (!args) wrong.push(`${at}: no function ${text(first)}`)
          else if (second && ts.isObjectLiteralExpression(second)) {
            for (const p of second.properties) if (p.name && !args.includes(p.name.text)) wrong.push(`${at}: ${text(first)}(${p.name.text})`)
          }
        }
        if (method === 'from' && text(first) && !/storage$/.test(node.expression.expression.getText())) {
          const table = text(first)
          if (!tables.has(table)) wrong.push(`${at}: no table ${table}`)
          else {
            checked++
            let step = node
            while (ts.isPropertyAccessExpression(step.parent) && ts.isCallExpression(step.parent.parent)) {
              const name = step.parent.name.text
              step = step.parent.parent
              const arg = step.arguments[0]
              if (name === 'select' && text(arg)) select(table, text(arg), at)
              if (FILTERS.has(name) && text(arg)) column(table, text(arg), at)
              if (WRITES.has(name) && arg) {
                const row = (value) => {
                  if (ts.isParenthesizedExpression(value)) return row(value.expression)
                  if (ts.isArrayLiteralExpression(value)) return value.elements.forEach(row)
                  if (ts.isCallExpression(value) && ts.isPropertyAccessExpression(value.expression) && value.expression.name.text === 'map' && ts.isArrowFunction(value.arguments[0])) return row(value.arguments[0].body)
                  if (!ts.isObjectLiteralExpression(value)) return
                  for (const p of value.properties) if (p.name && !ts.isComputedPropertyName(p.name)) column(table, p.name.text, at)
                }
                row(arg)
              }
            }
          }
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
  assert.ok(checked > 200, `only ${checked} queries found`)
  assert.deepEqual([...new Set(wrong)], [])
})
