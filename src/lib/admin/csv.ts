import { PRODUCT_STATUSES, PRODUCT_TYPES, type ProductStatus, type ProductType } from './catalogue.ts'

export interface CsvRowError {
  row: number
  field: string
  message: string
}

export interface ParsedProductCsvRow {
  rowNumber: number
  slug: string
  name?: string
  product_type?: ProductType
  subtype?: string
  status?: ProductStatus
  price_gbp?: number
  compare_at_gbp?: number
  sku?: string
  variant_title?: string
  cost_price_gbp?: number
  stock_count?: number
  short_description?: string
  tags?: string[]
}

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

/**
 * Validates CSV rows strictly before any DB write.
 * Blank cells are omitted (undefined) so incomplete rows NEVER silently overwrite valid data.
 */
export function validateProductCsv(raw: string): {
  rows: ParsedProductCsvRow[]
  errors: CsvRowError[]
} {
  const matrix = parseCsvText(raw)
  if (matrix.length < 2) {
    return {
      rows: [],
      errors: [{ row: 1, field: 'file', message: 'CSV must include a header row and at least one data row.' }],
    }
  }

  const headers = matrix[0].map((h) => h.toLowerCase().trim())
  const slugIdx = headers.indexOf('slug')
  if (slugIdx === -1) {
    return {
      rows: [],
      errors: [{ row: 1, field: 'slug', message: 'Missing required "slug" column in header.' }],
    }
  }

  const getCell = (row: string[], col: string): string => {
    const idx = headers.indexOf(col)
    return idx >= 0 && idx < row.length ? row[idx].trim() : ''
  }

  const rows: ParsedProductCsvRow[] = []
  const errors: CsvRowError[] = []

  for (let i = 1; i < matrix.length; i++) {
    const line = matrix[i]
    const rowNumber = i + 1
    const slug = getCell(line, 'slug')

    if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      errors.push({
        row: rowNumber,
        field: 'slug',
        message: 'Valid lowercase kebab-case slug is required.',
      })
      continue
    }

    const parsed: ParsedProductCsvRow = { rowNumber, slug }

    const name = getCell(line, 'name')
    if (name) parsed.name = name

    const productType = getCell(line, 'product_type')
    if (productType) {
      if (!PRODUCT_TYPES.includes(productType as ProductType)) {
        errors.push({
          row: rowNumber,
          field: 'product_type',
          message: `Invalid product_type "${productType}". Expected: ${PRODUCT_TYPES.join(', ')}`,
        })
      } else {
        parsed.product_type = productType as ProductType
      }
    }

    const subtype = getCell(line, 'subtype')
    if (subtype) parsed.subtype = subtype

    const status = getCell(line, 'status')
    if (status) {
      if (!PRODUCT_STATUSES.includes(status as ProductStatus)) {
        errors.push({
          row: rowNumber,
          field: 'status',
          message: `Invalid status "${status}". Expected: ${PRODUCT_STATUSES.join(', ')}`,
        })
      } else {
        parsed.status = status as ProductStatus
      }
    }

    const priceRaw = getCell(line, 'price_gbp')
    if (priceRaw) {
      const n = Number(priceRaw)
      if (!Number.isFinite(n) || n < 0) {
        errors.push({ row: rowNumber, field: 'price_gbp', message: 'Must be a non-negative number.' })
      } else {
        parsed.price_gbp = n
      }
    }

    const compareRaw = getCell(line, 'compare_at_gbp')
    if (compareRaw) {
      const n = Number(compareRaw)
      if (!Number.isFinite(n) || n < 0) {
        errors.push({ row: rowNumber, field: 'compare_at_gbp', message: 'Must be a non-negative number.' })
      } else {
        parsed.compare_at_gbp = n
      }
    }

    const sku = getCell(line, 'sku')
    if (sku) parsed.sku = sku

    const variantTitle = getCell(line, 'variant_title')
    if (variantTitle) parsed.variant_title = variantTitle

    const costRaw = getCell(line, 'cost_price_gbp')
    if (costRaw) {
      const n = Number(costRaw)
      if (!Number.isFinite(n) || n < 0) {
        errors.push({ row: rowNumber, field: 'cost_price_gbp', message: 'Must be a non-negative number.' })
      } else {
        parsed.cost_price_gbp = n
      }
    }

    const stockRaw = getCell(line, 'stock_count')
    if (stockRaw) {
      const n = Number(stockRaw)
      if (!Number.isInteger(n) || n < 0) {
        errors.push({ row: rowNumber, field: 'stock_count', message: 'Must be a non-negative integer.' })
      } else {
        parsed.stock_count = n
      }
    }

    const shortDesc = getCell(line, 'short_description')
    if (shortDesc) parsed.short_description = shortDesc

    const tagsRaw = getCell(line, 'tags')
    if (tagsRaw) {
      parsed.tags = tagsRaw
        .split('|')
        .map((t) => t.trim())
        .filter(Boolean)
    }

    rows.push(parsed)
  }

  return { rows, errors }
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}
