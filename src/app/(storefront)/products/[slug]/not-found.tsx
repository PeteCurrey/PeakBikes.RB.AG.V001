import { Link } from '@/lib/next-link'

export default function ProductNotFound() {
  return (
    <div className="min-h-[70vh] bg-page pt-[var(--nav-height)]">
      <div className="wrap py-16 lg:py-24">
        <h1 className="title-section">This product is not in the shop</h1>
        <p className="mt-3 text-lg text-body">It may have sold out for good, or the link may be wrong.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/shop" className="btn btn-primary">See everything we sell</Link>
          <Link href="/services" className="btn btn-secondary">Go to the workshop</Link>
        </div>
      </div>
    </div>
  )
}
