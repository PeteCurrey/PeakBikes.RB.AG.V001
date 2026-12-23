"use client"

import React from 'react'
import { Minus, Plus, Trash2, X } from 'lucide-react'
import { FREE_DELIVERY_THRESHOLD_GBP, STANDARD_DELIVERY_GBP } from '@/config/facts'
import { Link } from '@/lib/next-link'
import { getVariantStock } from '@/lib/storefront/cart-utils'
import { useCart } from '../../context/CartContext.jsx'
import { Modal } from '../ui/Modal'

const money = (value) => `£${value.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function CartDrawer() {
  const { isCartOpen } = useCart()
  return isCartOpen ? <Basket /> : null
}

function Basket() {
  const { cartItems, cartCount, cartSubtotal, closeCart, updateQuantity, removeFromCart, freeShippingUnlocked, amountToFreeShipping } = useCart()
  const delivery = freeShippingUnlocked ? 0 : STANDARD_DELIVERY_GBP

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
            <p className="border-b border-line bg-page px-5 py-3 text-sm text-body">
              {freeShippingUnlocked
                ? 'Your order has free delivery.'
                : `Spend ${money(Number(amountToFreeShipping))} more for free delivery. It is free from £${FREE_DELIVERY_THRESHOLD_GBP}.`}
            </p>
            <ul className="flex-1 divide-y divide-line px-5">
              {cartItems.map((item) => (
                <li key={item.variantId || `${item.product.id}-${item.size}`} className="flex gap-4 py-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded bg-sunken">
                    {item.product.image && <img src={item.product.image} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link to={`/products/${item.product.slug}`} onClick={closeCart} className="text-base font-medium leading-snug hover:text-brand">
                          {item.product.name}
                        </Link>
                        {item.product.variants?.length > 1 && <p className="text-sm text-muted">{item.variantTitle || item.size}</p>}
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
                  </div>
                </li>
              ))}
            </ul>
            <div className="sticky bottom-0 border-t border-line bg-surface p-5">
              <dl className="space-y-1.5 text-base">
                <div className="flex justify-between text-body"><dt>Subtotal</dt><dd className="tabular-nums">{money(cartSubtotal)}</dd></div>
                <div className="flex justify-between text-body"><dt>UK delivery</dt><dd className="tabular-nums">{delivery ? money(delivery) : 'Free'}</dd></div>
                <div className="flex justify-between pt-1 text-lg font-semibold"><dt>Total</dt><dd className="tabular-nums">{money(cartSubtotal + delivery)}</dd></div>
              </dl>
              <Link to="/checkout" onClick={closeCart} className="btn btn-primary mt-4 min-h-[52px] w-full text-base">Checkout</Link>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
