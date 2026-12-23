import { facetParam, sectionChildren, shopSection, SORTS, TOP_SECTIONS, type ShopSection } from '../../config/shop.ts'
import type { CatalogueQuery } from './catalogue'

export const PAGE_SIZE = 24
/** Choices on a size or colour that make useful filters. */
const OPTION_FACETS = ['size', 'colour', 'color', 'length', 'width', 'speed']

export type RawParams = Record<string, string | string[] | undefined>
export interface ListState {
  q: string
  type: ShopSection | null
  filters: Record<string, string[]>
  min: number | null
  max: number | null
  stock: 'now' | 'any' | null
  sort: string
  page: number
}

const all = (value: string | string[] | undefined) =>
  [...new Set((Array.isArray(value) ? value : value ? [value] : []).map((v) => v.trim().slice(0, 120)).filter(Boolean))].slice(0, 20)
const amount = (value: string | string[] | undefined) => {
  const text = all(value)[0]
  const number = Number(text)
  return text && Number.isFinite(number) && number >= 0 ? Math.min(number, 1_000_000) : null
}

/** The narrower lists offered inside a list that covers several kinds. */
export const typesFor = (section: ShopSection): ShopSection[] =>
  section.path === '/shop' || section.path === '/sale' ? TOP_SECTIONS : section.path === '/bikes/all' ? sectionChildren(shopSection('/bikes')!) : []
export const typeParam = (section: ShopSection) => section.path.split('/').at(-1)!

/** Filter names in the address, and the database key each one means. */
export function facetKeys(section: ShopSection): Map<string, string> {
  return new Map([
    ['brand', 'brand'],
    ...OPTION_FACETS.map((name): [string, string] => [name, `option:${name}`]),
    ...(section.facets ?? []).map((name): [string, string] => [facetParam(name), `spec:${name}`]),
  ])
}

export function readListState(section: ShopSection, params: RawParams): ListState {
  const filters: Record<string, string[]> = {}
  for (const [param, key] of facetKeys(section)) {
    const values = all(params[param])
    if (values.length > 0) filters[key] = values
  }
  const stock = all(params.stock)[0]
  const sort = all(params.sort)[0]
  return {
    q: all(params.q)[0]?.slice(0, 80) ?? '',
    type: typesFor(section).find((type) => typeParam(type) === all(params.type)[0]) ?? null,
    filters,
    min: amount(params.min),
    max: amount(params.max),
    stock: stock === 'now' || stock === 'any' ? stock : null,
    sort: SORTS.some((option) => option.value === sort) ? sort : 'recommended',
    page: Math.min(Math.max(1, Math.floor(Number(all(params.page)[0]) || 1)), 1000),
  }
}

export function toCatalogueQuery(section: ShopSection, state: ListState): CatalogueQuery {
  const within = state.type ?? section
  return {
    ...(within.types && { types: within.types }),
    ...(within.kinds && { kinds: within.kinds }),
    ...(section.path === '/sale' && { sale: true }),
    ...(state.q && { q: state.q }),
    ...(state.min !== null && { min: state.min }),
    ...(state.max !== null && { max: state.max }),
    ...(state.stock && { stock: state.stock }),
    filters: state.filters,
    facets: section.facets ?? [],
    sort: state.sort,
    limit: PAGE_SIZE,
    offset: (state.page - 1) * PAGE_SIZE,
  }
}

/** The address for a list in a given state. Values are sorted, so one choice has one address. */
export function listHref(section: ShopSection, state: ListState, change: Partial<ListState> = {}): string {
  const next = { ...state, page: 1, ...change }
  const params = new URLSearchParams()
  if (next.q) params.set('q', next.q)
  if (next.type) params.set('type', typeParam(next.type))
  for (const [param, key] of facetKeys(section)) for (const value of [...(next.filters[key] ?? [])].sort()) params.append(param, value)
  if (next.stock) params.set('stock', next.stock)
  if (next.min !== null) params.set('min', String(next.min))
  if (next.max !== null) params.set('max', String(next.max))
  if (next.sort !== 'recommended') params.set('sort', next.sort)
  if (next.page > 1) params.set('page', String(next.page))
  const query = params.toString()
  return query ? `${section.path}?${query}` : section.path
}

export function toggleFilter(state: ListState, key: string, value: string): Record<string, string[]> {
  const now = state.filters[key] ?? []
  const next = now.includes(value) ? now.filter((v) => v !== value) : [...now, value]
  const { [key]: _old, ...rest } = state.filters
  return next.length > 0 ? { ...rest, [key]: next } : rest
}
export const hasFilters = (state: ListState) =>
  Object.keys(state.filters).length > 0 || state.min !== null || state.max !== null || state.stock !== null
