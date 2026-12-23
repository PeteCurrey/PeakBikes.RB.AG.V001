import React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Check, X } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { facetLabel, sectionChildren, sectionParent, shopSection, SORTS, type ShopSection } from '@/config/shop'
import type { CatalogueCount } from '@/lib/storefront/catalogue'
import { pageCounts, pageSearch } from '@/lib/storefront/page-data'
import { hasFilters, listHref, PAGE_SIZE, readListState, toCatalogueQuery, toggleFilter, typesFor, facetKeys, type ListState, type RawParams } from '@/lib/storefront/list-query'
import { PageHero } from '@/components/layout/PageHero'
import { EmptyCatalogueState } from '@/components/ui/EmptyCatalogueState'
import ProductCard from '@/components/ui/ProductCard.jsx'
import { FilterPanel, SortSelect } from './ListControls'

const sells = (section: ShopSection, counts: CatalogueCount[]) =>
  counts.some((row) => (!section.types || section.types.includes(row.product_type as any)) && (!section.kinds || section.kinds.includes(row.subtype ?? '')))

/** Empty sections, searches and filtered lists stay out of search engines. Their links are still followed. */
export async function sectionRobots(path: string, params: RawParams = {}): Promise<Metadata['robots']> {
  const section = shopSection(path)
  const hidden = { index: false, follow: true }
  if (!section || Object.keys(params).some((key) => key !== 'page')) return hidden
  const found = await pageSearch({ types: section.types, kinds: section.kinds, sale: path === '/sale' || undefined, limit: 1 })
  // A fault in the database must not take pages out of Google
  return found.available && found.total === 0 ? hidden : undefined
}

export async function listMetadata(path: string, searchParams?: Promise<RawParams>): Promise<Metadata> {
  const section = shopSection(path)
  if (!section) return { title: 'Page not found | Peak Bikes', robots: { index: false } }
  const params = (await searchParams) ?? {}
  const page = Number(params.page) > 1 ? Math.floor(Number(params.page)) : 1
  return {
    title: `${section.title}${page > 1 ? `, page ${page}` : ''} | Peak Bikes`,
    description: `${section.title} from Peak Bikes in Chesterfield, with prices and stock shown on every product.${page > 1 ? ` Page ${page}.` : ''}`,
    alternates: { canonical: page > 1 ? `${path}?page=${page}` : path },
    robots: await sectionRobots(path, params),
  }
}

const chip = (active: boolean) =>
  `inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-4 text-sm font-medium ${active ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink hover:border-ink'}`

/** One filter value. A link, so every choice has its own address and works without scripts. */
function Choice({ href, label, count, on }: { href: string; label: string; count?: number; on: boolean }) {
  return (
    <Link href={href} scroll={false} prefetch={false} rel="nofollow" aria-current={on ? 'true' : undefined}
      className="flex min-h-[40px] items-center gap-3 text-base text-body hover:text-ink">
      <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border ${on ? 'border-brand bg-brand text-white' : 'border-line-strong bg-surface'}`}>
        {on && <Check size={14} strokeWidth={3} />}
      </span>
      <span className={on ? 'font-medium text-ink' : ''}>{label}{on && <span className="sr-only"> (chosen, select to remove)</span>}</span>
      {count !== undefined && <span className="ml-auto text-sm tabular-nums text-muted">{count}</span>}
    </Link>
  )
}

export async function ShopList({ path, searchParams }: { path: string; searchParams: Promise<RawParams> }) {
  const section = shopSection(path)
  if (!section) notFound()
  const state = readListState(section, await searchParams)
  const [result, counts] = await Promise.all([pageSearch(toCatalogueQuery(section, state)), pageCounts()])

  const parent = sectionParent(section)
  const isBikeList = section.path === '/bikes/all'
  const crumbs = [
    { label: 'Home', href: '/' },
    ...(parent ? [{ label: parent.title, href: parent.path }] : []),
    { label: state.q ? `Search: ${state.q}` : section.title },
  ]
  const stocked = (other: ShopSection) => sells(other, counts)
  const types = typesFor(section).filter((type) => type === state.type || stocked(type))
  const siblings = section.path === '/shop' || section.path === '/sale' || isBikeList
    ? [] : sectionChildren(section).filter((other) => other.path === section.path || stocked(other))

  const title = state.q ? `Results for “${state.q}”` : state.type ? (section.path === '/sale' ? `${state.type.title}: offers` : state.type.title) : section.title
  const go = (change: Partial<ListState>) => listHref(section, state, change)

  if (!result.available) {
    return (
      <div className="min-h-screen bg-page">
        <PageHero title={title} crumbs={crumbs} />
        <EmptyCatalogueState heading="We cannot show our products at the moment" message="Something is wrong at our end. Please try again shortly. You can still ask us about a bike or part." />
      </div>
    )
  }

  const keys = [...facetKeys(section).values()].filter((key) => {
    const values = result.facets[key] ?? []
    return values.length > 1 || state.filters[key]
  })
  const labelOf = (key: string, value: string) => result.facets[key]?.find((option) => option.value === value)?.label ?? value
  const chosen = [
    ...Object.entries(state.filters).flatMap(([key, values]) => values.map((value) => ({
      label: key === 'brand' ? labelOf(key, value) : `${facetLabel(key)}: ${labelOf(key, value)}`, href: go({ filters: toggleFilter(state, key, value) }),
    }))),
    ...(state.stock ? [{ label: state.stock === 'now' ? 'In stock with us' : 'In stock or to order', href: go({ stock: null }) }] : []),
    ...(state.min !== null ? [{ label: `From £${state.min}`, href: go({ min: null }) }] : []),
    ...(state.max !== null ? [{ label: `Up to £${state.max}`, href: go({ max: null }) }] : []),
  ]
  const clear = go({ filters: {}, min: null, max: null, stock: null })
  const pages = Math.ceil(result.total / PAGE_SIZE)
  const hidden = [...new URLSearchParams(go({ min: null, max: null }).split('?')[1] ?? '')]

  return (
    <div className="min-h-screen bg-page">
      <PageHero title={title} crumbs={crumbs} />
      <div className="wrap py-6 lg:py-10">
        {(types.length > 0 || siblings.length > 0) && (
          <nav aria-label="Kinds of product" className="hide-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-4 sm:mx-0 sm:flex-wrap sm:px-0">
            {types.length > 0
              ? <>
                  <Link href={go({ type: null, filters: {} })} aria-current={state.type ? undefined : 'page'} className={chip(!state.type)}>All</Link>
                  {types.map((type) => <Link key={type.path} href={go({ type, filters: {} })} aria-current={state.type === type ? 'page' : undefined} className={chip(state.type === type)}>{type.title}</Link>)}
                </>
              : <>
                  <Link href={(parent ?? section).path} aria-current={parent ? undefined : 'page'} className={chip(!parent)}>All</Link>
                  {siblings.map((other) => <Link key={other.path} href={other.path} aria-current={other.path === section.path ? 'page' : undefined} className={chip(other.path === section.path)}>{other.title}</Link>)}
                </>}
          </nav>
        )}

        {result.sectionTotal === 0 ? (
          <div className="rounded border border-line bg-surface p-6 sm:p-10">
            <h2 className="text-2xl font-medium">
              {state.q ? `Nothing found for “${state.q}”` : section.path === '/shop' ? 'Our online shop opens soon' : section.path === '/sale' ? 'There are no offers at the moment' : 'We have none of these to order online yet'}
            </h2>
            <p className="mt-2 max-w-2xl text-base text-body">
              {state.q ? 'Check the spelling, or try a wider word such as “fork” or “helmet”.' : 'Tell us what you are looking for, or book your bike into the workshop.'}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/services/workshop-booking" className="btn btn-primary">Book a service</Link>
              <Link href="/info/contact" className="btn btn-secondary">Ask us about a bike or part</Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-3">
              <p role="status" className="text-base text-body">{result.total === 1 ? '1 product' : `${result.total.toLocaleString('en-GB')} products`}</p>
              <SortSelect value={state.sort} options={SORTS.map((sort) => ({ ...sort, href: go({ sort: sort.value }) }))} />
            </div>
            {chosen.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-4">
                {chosen.map((filter) => (
                  <Link key={filter.label} href={filter.href} scroll={false} prefetch={false} aria-label={`Remove filter: ${filter.label}`}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-sage px-4 text-sm font-medium text-ink hover:bg-brand-pale">
                    {filter.label} <X size={14} aria-hidden="true" />
                  </Link>
                ))}
                <Link href={clear} scroll={false} prefetch={false} className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-brand underline-offset-4 hover:underline">Clear all</Link>
              </div>
            )}

            <div className="flex flex-col gap-6 pt-6 lg:flex-row lg:items-start lg:gap-8">
              <FilterPanel count={chosen.length}>
                <h2 className="text-lg font-medium">Filters</h2>
                <div role="group" aria-label="Stock">
                  <p className="mb-1 text-sm font-semibold">Stock</p>
                  <Choice label="In stock with us" count={result.stock.now} on={state.stock === 'now'} href={go({ stock: state.stock === 'now' ? null : 'now' })} />
                  <Choice label="In stock or to order" count={result.stock.any} on={state.stock === 'any'} href={go({ stock: state.stock === 'any' ? null : 'any' })} />
                </div>
                {result.price && (result.price.max > result.price.min || state.min !== null || state.max !== null) && (
                  <form action={section.path} aria-label="Price">
                    <p className="mb-2 text-sm font-semibold">Price</p>
                    {hidden.map(([name, value], index) => <input key={index} type="hidden" name={name} value={value} />)}
                    <div className="flex items-center gap-2">
                      <input name="min" type="number" min={0} inputMode="numeric" aria-label="Lowest price in pounds" placeholder={`£${result.price.min}`} defaultValue={state.min ?? ''} key={`min${state.min}`} className="field min-w-0 px-2" />
                      <span className="text-sm text-muted">to</span>
                      <input name="max" type="number" min={0} inputMode="numeric" aria-label="Highest price in pounds" placeholder={`£${result.price.max}`} defaultValue={state.max ?? ''} key={`max${state.max}`} className="field min-w-0 px-2" />
                    </div>
                    <button type="submit" className="btn btn-secondary mt-2 w-full">Set price</button>
                  </form>
                )}
                {keys.map((key) => {
                  const options = (result.facets[key] ?? []).filter((option) => option.count > 0 || state.filters[key]?.includes(option.value))
                  const link = (option: (typeof options)[number]) => (
                    <Choice key={option.value} label={option.label} count={option.count} on={Boolean(state.filters[key]?.includes(option.value))} href={go({ filters: toggleFilter(state, key, option.value) })} />
                  )
                  return options.length > 0 && (
                    <div key={key} role="group" aria-label={facetLabel(key)}>
                      <p className="mb-1 text-sm font-semibold">{facetLabel(key)}</p>
                      {options.slice(0, 8).map(link)}
                      {options.length > 8 && (
                        <details>
                          <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-brand">Show {options.length - 8} more</summary>
                          {options.slice(8).map(link)}
                        </details>
                      )}
                    </div>
                  )
                })}
              </FilterPanel>

              <div className="min-w-0 flex-1">
                {result.products.length === 0 ? (
                  <div className="rounded border border-line bg-surface p-6 sm:p-10">
                    <h2 className="text-xl font-medium">{result.total > 0 ? 'There is no page with that number' : 'Nothing matches those filters'}</h2>
                    <p className="mt-2 text-base text-body">{hasFilters(state) ? 'Take one off, or clear them all to see every product.' : 'Go back to the first page.'}</p>
                    <Link href={clear} className="btn btn-primary mt-5">{hasFilters(state) ? 'Clear all filters' : 'First page'}</Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-5">
                    <h2 className="sr-only">Products</h2>
                    {result.products.map((product) => <ProductCard key={product.id} product={product} />)}
                  </div>
                )}
                {pages > 1 && (
                  <nav aria-label="Pages" className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                    {state.page > 1 ? <Link href={go({ page: state.page - 1 })} rel="prev" className="btn btn-secondary">Previous</Link> : <span />}
                    <span className="text-base text-body">Page {state.page} of {pages}</span>
                    {state.page < pages ? <Link href={go({ page: state.page + 1 })} rel="next" className="btn btn-secondary">Next</Link> : <span />}
                  </nav>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
