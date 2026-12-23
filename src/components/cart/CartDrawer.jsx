"use client"

import React, { useEffect } from 'react'
import { Minus, Plus, Trash2, X } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { availability } from '@/lib/storefront/availability'
import { getVariantStock } from '@/lib/storefront/cart-utils'
import { useCart } from '../../context/CartContext.jsx'
import { Modal } from '../ui/Modal'
import { Photo } from '@/components/ui/Photo'

const money = (value) => `£${value.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function CartDrawer() {
  const { isCartOpen } = useCart()
  return isCartOpen ? <Basket /> : null
}

function Basket() {
  const {
    cartItems, cartCount, cartSubtotal, closeCart, updateQuantity, removeFromCart, setFitting, refreshBasket,
    fittings, fittingSubtotal, deliveryPrice, freeShippingUnlocked, amountToFreeShipping,
  } = useCart()
  useEffect(() => { refreshBasket() }, [refreshBasket])
  const collecting = fittings.length > 0
  const delivery = collecting ? 0 : deliveryPrice
  const blocked = cartItems.some((item) => item.gone || getVariantStock(item.product, item.variantId) < item.quantity)

  return (
    <Modal label="Your basket" onClose={closeCart} placement="right">
      <div className="flex min-h-full flex-col">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface py-3 pl-5 pr-3">
          <h2 className="text-xl font-medium">Your basket ({cartCount})</h2>
          <button type="button" onClick={closeCart} aria-label="Close basket" className="flex h-11 w-11 items-center justify-center rounded hover:bg-sunken">
            <X size={22} />
          </button>
        </div>

        {cartItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-start gap-3 p-5 pt-10">
            <p className="text-lg font-medium">Your basket is empty</p>
            <p className="text-base text-body">Add a bike or part, or book your bike into the workshop.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Link to="/bikes" onClick={closeCart} className="btn btn-primary">Shop bikes and parts</Link>
              <Link to="/services/workshop-booking" onClick={closeCart} className="btn btn-secondary">Book a service</Link>
            </div>
          </div>
        ) : (
          <>
            {(collecting || amountToFreeShipping !== null) && (
              <p className="border-b border-line bg-page px-5 py-3 text-sm text-body">
                {collecting
                  ? 'You bring your bike to our workshop and collect everything together.'
                  : freeShippingUnlocked ? 'Your order has free delivery.' : `Spend ${money(amountToFreeShipping)} more for free delivery.`}
              </p>
            )}
            <ul className="flex-1 divide-y divide-line px-5">
              {cartItems.map((item) => (
                <li key={item.variantId || `${item.product.id}-${item.size}`} className="flex gap-4 py-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded bg-sunken">
                    {item.product.image && <Photo src={item.product.image} alt="" className="h-full w-full object-cover" sizes="96px" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link to={`/products/${item.product.slug}`} onClick={closeCart} className="text-base font-medium leading-snug hover:text-brand">
                          {item.product.name}
                        </Link>
                        {item.product.variants?.length > 1 && <p className="text-sm text-muted">{item.variantTitle || item.size}</p>}
                        <StockNote item={item} />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product.id, item.size, item.variantId)}
                        aria-label={`Remove ${item.product.name}`}
                        className="-mr-3 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center text-muted hover:text-ink"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded border border-line-strong">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.size, -1, item.variantId)}
                          aria-label="Decrease quantity"
                          className="flex h-11 w-11 items-center justify-center hover:bg-sunken"
                        >
                          <Minus size={15} />
                        </button>
                        <span className="w-8 text-center text-base tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.size, 1, item.variantId)}
                          disabled={item.quantity >= getVariantStock(item.product, item.variantId)}
                          aria-label="Increase quantity"
                          className="flex h-11 w-11 items-center justify-center hover:bg-sunken disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                      <span className="text-base font-semibold tabular-nums">{money(Number(item.price) * item.quantity)}</span>
                    </div>
                    {item.offer && (
                      <label className="mt-2 flex min-h-[44px] items-center gap-3 text-sm text-ink">
                        <input type="checkbox" className="h-5 w-5 shrink-0 accent-brand" checked={Boolean(item.fit)} onChange={(e) => setFitting(item.variantId, e.target.checked)} />
                        Fit it for me, {money(item.offer.single.priceGbp)}{item.offer.pair ? ` or ${money(item.offer.pair.priceGbp)} for two` : ''}
                      </label>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <div className="sticky bottom-0 border-t border-line bg-surface p-5">
              <dl className="space-y-1.5 text-base">
                <div className="flex justify-between text-body"><dt>Subtotal</dt><dd className="tabular-nums">{money(cartSubtotal)}</dd></div>
                {fittings.map((job) => (
                  <div key={job.slug} className="flex justify-between gap-4 text-body"><dt>{job.name}</dt><dd className="tabular-nums">{money(job.priceGbp)}</dd></div>
                ))}
                <div className="flex justify-between gap-4 text-body">
                  <dt>{collecting ? 'Collect with your bike' : 'UK delivery'}</dt>
                  <dd className="text-right tabular-nums">{delivery === null ? 'Priced at checkout' : delivery ? money(delivery) : 'Free'}</dd>
                </div>
                <div className="flex justify-between pt-1 text-lg font-semibold"><dt>Total{delivery === null ? ' before delivery' : ''}</dt><dd className="tabular-nums">{money(cartSubtotal + fittingSubtotal + (delivery ?? 0))}</dd></div>
              </dl>
              {blocked
                ? <p role="status" className="mt-4 text-base font-medium text-red-700">Something in your basket is not available in that quantity. Change it to check out.</p>
                : <Link to="/checkout" onClick={closeCart} className="btn btn-primary mt-4 min-h-[52px] w-full text-base">Checkout</Link>}
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}

/** Says so when an item has gone, run short, or comes from a supplier. */
function StockNote({ item }) {
  const variant = item.product.variants?.find((v) => v.id === item.variantId)
  const stock = getVariantStock(item.product, item.variantId)
  if (item.gone || stock === 0) return <p className="text-sm font-medium text-red-700">No longer available</p>
  if (stock < item.quantity) return <p className="text-sm font-medium text-red-700">Only {stock} available</p>
  if ((variant?.ownStock ?? 0) >= item.quantity) return null
  return <p className="text-sm text-muted">{availability({ supply: 'supplier', leadTimeDays: variant?.leadTimeDays }).label}</p>
}
