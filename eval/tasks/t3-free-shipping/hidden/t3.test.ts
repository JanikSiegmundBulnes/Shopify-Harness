import { describe, expect, it } from 'vitest'
import * as cart from '../lib/cart'
import type { CartItem } from '../lib/cart'

const amountToFreeShipping = (cart as unknown as Record<string, (i: CartItem[], t: number) => Record<string, number>>)
  .amountToFreeShipping!

function line(id: number, price: number, qty: number, currency = 'USD', isAvailable = true): CartItem {
  return {
    key: `s.com:${id}`, storeDomain: 's.com', storeName: 'S', currency, productUid: `s.com:${id}`,
    productHandle: `p${id}`, productTitle: `P${id}`, variantId: id, variantTitle: null, imageSrc: null,
    unitPriceCents: price, compareAtCents: null, quantity: qty, isAvailable,
    previousUnitPriceCents: null, addedAt: 0,
  }
}

describe('eval t3: amountToFreeShipping', () => {
  it('AC-1', () => expect(amountToFreeShipping([line(1, 1500, 2)], 5000)).toEqual({ USD: 2000 }))
  it('AC-2', () => expect(amountToFreeShipping([line(1, 6000, 1)], 5000)).toEqual({ USD: 0 }))
  it('AC-3', () => expect(amountToFreeShipping([line(1, 1000, 1), line(2, 9000, 1, 'USD', false)], 5000)).toEqual({ USD: 4000 }))
  it('AC-3b: currency with only unavailable items is left out', () =>
    expect(amountToFreeShipping([line(1, 1000, 1), line(2, 1000, 1, 'EUR', false)], 5000)).toEqual({ USD: 4000 }))
  it('AC-4', () => expect(amountToFreeShipping([line(1, 1000, 1), line(2, 2000, 1, 'EUR')], 5000)).toEqual({ USD: 4000, EUR: 3000 }))
  it('AC-5', () => expect(amountToFreeShipping([], 5000)).toEqual({}))
})
