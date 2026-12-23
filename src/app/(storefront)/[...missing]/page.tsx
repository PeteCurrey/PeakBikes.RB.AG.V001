import { notFound } from 'next/navigation'

/** Any address nothing else answers gets the shop's own 404, with its header and links. */
export default function MissingPage() {
  notFound()
}
