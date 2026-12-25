import { PRODUCT_STATUSES, PRODUCT_TYPES, TAX_CLASSES, type ProductStatus, type ProductType } from './catalogue.ts'
import { SHIPPING_CLASSES, type ShippingClass } from '../../config/delivery.ts'

export interface CsvRowError {
  row: number
  field: string
  message: string
}

export interface ParsedProductCsvRow {
  rowNumber: number
  slug?: string
  name?: string
  brand?: string
  category?: string
  product_type?: ProductType
  subtype?: string
  status?: ProductStatus
  sku?: string
  barcode?: string
  supplier?: string
  supplier_sku?: string
  variant_title?: string
  price_gbp?: number
  compare_at_gbp?: number
  cost_price_gbp?: number
  stock_count?: number
  weight_grams?: number
  shipping_class?: ShippingClass
  tax_class?: string
  image_urls?: string[]
  image_rights?: 'own' | 'supplier'
  short_description?: string
  description?: string
  tags?: string[]
  options?: Record<string, string>
  specs?: Record<string, string>
  geometry?: Record<string, string>
}

export const PRODUCT_CSV_COLUMNS = [
  'slug', 'name', 'brand', 'category', 'product_type', 'subtype', 'status', 'sku', 'barcode', 'supplier', 'supplier_sku',
  'variant_title', 'price_gbp', 'compare_at_gbp', 'cost_price_gbp', 'stock_count', 'weight_grams', 'shipping_class', 'tax_class',
  'image_urls', 'image_rights', 'short_description', 'description', 'tags',
] as const

/** Barcodes are 8 to 14 digits. A spreadsheet that saved one as 5.03E+12 has already lost digits. */
export const isBarcode = (value: string) => /^\d{8,14}$/.test(value)

export function parseCsvText(raw: string): string[][] {
  const rows: string[][] = []
  let current: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    const next = raw[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      current.push(field.trim())
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i++
      current.push(field.trim())
      if (current.some((c) => c.length > 0)) {
        rows.push(current)
      }
      current = []
      field = ''
    } else {
      field += ch
    }
  }

  current.push(field.trim())
  if (current.some((c) => c.length > 0)) {
    rows.push(current)
  }

  return rows
}

const GROUPS = { option: 'options', spec: 'specs', geometry: 'geometry' } as const

/**
 * Checks every row before anything is written. A blank cell is left out, so it can never clear
 * what is already saved. Extra columns: "option:size", "spec:Wheel Size", "geometry:Reach".
 */
export function validateProductCsv(raw: string): { rows: ParsedProductCsvRow[]; errors: CsvRowError[] } {
  const matrix = parseCsvText(raw.replace(/^\uFEFF/, ''))
  if (matrix.length < 2) {
    return { rows: [], errors: [{ row: 1, field: 'file', message: 'The file needs a header row and at least one product row.' }] }
  }
  const titles = matrix[0].map((title) => title.trim())
  const headers = titles.map((title) => title.toLowerCase())
  const errors: CsvRowError[] = []
  if (!['slug', 'barcode', 'supplier_sku', 'sku'].some((column) => headers.includes(column))) {
    return { rows: [], errors: [{ row: 1, field: 'file', message: 'The file needs a barcode, supplier_sku, sku or slug column.' }] }
  }
  headers.forEach((header, i) => {
    if (header && !PRODUCT_CSV_COLUMNS.includes(header as any) && !/^(option|spec|geometry):.+/.test(header)) {
      errors.push({ row: 1, field: titles[i], message: `We do not know the column "${titles[i]}". Rename it or take it out.` })
    }
    if (headers.indexOf(header) !== i) errors.push({ row: 1, field: titles[i], message: `The column "${titles[i]}" appears twice.` })
  })

  const rows: ParsedProductCsvRow[] = []
  const seen = new Map<string, number>()

  matrix.slice(1).forEach((line, index) => {
    const row = index + 2
    const fail = (field: string, message: string) => errors.push({ row, field, message })
    const cell = (column: string) => line[headers.indexOf(column)]?.trim() ?? ''
    const parsed: ParsedProductCsvRow = { rowNumber: row }

    for (const column of ['name', 'brand', 'category', 'subtype', 'sku', 'supplier', 'supplier_sku', 'variant_title', 'short_description', 'description'] as const) {
      if (cell(column)) parsed[column] = cell(column)
    }
    const slug = cell('slug')
    if (slug) {
      if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) parsed.slug = slug
      else fail('slug', 'Use small letters, numbers and hyphens only.')
    } else if (!cell('barcode') && !cell('supplier_sku') && !cell('sku')) {
      fail('slug', 'Give a barcode, supplier code, SKU or slug, so we know which product this is.')
    }
    const barcode = cell('barcode')
    if (barcode) {
      if (isBarcode(barcode)) parsed.barcode = barcode
      else fail('barcode', 'A barcode is 8 to 14 digits. Format the column as text in your spreadsheet.')
    }
    if (parsed.supplier_sku && !parsed.supplier) fail('supplier', 'Say which supplier the code belongs to.')

    for (const [column, choices] of [
      ['product_type', PRODUCT_TYPES], ['status', PRODUCT_STATUSES.filter((s) => s !== 'scheduled')],
      ['shipping_class', SHIPPING_CLASSES.map((c) => c.value)], ['image_rights', ['own', 'supplier']],
      ['tax_class', TAX_CLASSES.map((c) => c.value)],
    ] as const) {
      const value = cell(column)
      if (!value) continue
      if ((choices as readonly string[]).includes(value)) (parsed as any)[column] = value
      else fail(column, `"${value}" is not one of: ${choices.join(', ')}.`)
    }
    for (const column of ['price_gbp', 'compare_at_gbp', 'cost_price_gbp'] as const) {
      const value = cell(column).replace(/^£/, '').replace(/,(?=\d{3}(\D|$))/g, '')
      if (!value) continue
      if (/^\d+(\.\d{1,2})?$/.test(value)) parsed[column] = Number(value)
      else fail(column, 'Use pounds and pence, such as 24.99.')
    }
    for (const column of ['stock_count', 'weight_grams'] as const) {
      const value = cell(column)
      if (!value) continue
      if (/^\d+$/.test(value)) parsed[column] = Number(value)
      else fail(column, 'Use a whole number.')
    }
    const images = cell('image_urls').split('|').map((url) => url.trim()).filter(Boolean)
    if (images.length > 0) {
      if (images.every((url) => /^(https:\/\/|\/)\S+$/.test(url))) parsed.image_urls = images
      else fail('image_urls', 'Each image needs a full https address. Put | between them.')
    }
    const tags = cell('tags').split('|').map((tag) => tag.trim()).filter(Boolean)
    if (tags.length > 0) parsed.tags = tags

    headers.forEach((header, i) => {
      const group = header.match(/^(option|spec|geometry):/)?.[1] as keyof typeof GROUPS | undefined
      const value = line[i]?.trim()
      if (!group || !value) return
      const key = titles[i].slice(group.length + 1).trim()
      const target = GROUPS[group]
      parsed[target] = { ...parsed[target], [group === 'option' ? key.toLowerCase() : key]: value }
    })

    for (const [field, key] of [['barcode', parsed.barcode], ['sku', parsed.sku]] as const) {
      if (!key) continue
      const first = seen.get(`${field}:${key}`)
      if (first) fail(field, `This is also on row ${first}.`)
      else seen.set(`${field}:${key}`, row)
    }
    rows.push(parsed)
  })

  return { rows: errors.length ? rows.filter((r) => !errors.some((e) => e.row === r.rowNumber)) : rows, errors }
}

/** The names the import function in the database uses. */
export function toImportRow(row: ParsedProductCsvRow) {
  const { rowNumber, price_gbp, compare_at_gbp, cost_price_gbp, stock_count, image_urls, ...rest } = row
  return { ...rest, row: rowNumber, price: price_gbp, rrp: compare_at_gbp, cost: cost_price_gbp, stock: stock_count, images: image_urls }
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}
