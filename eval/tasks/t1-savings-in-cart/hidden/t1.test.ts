import { describe, expect, it } from 'vitest'
import * as cart from '../lib/cart'
import type { CartItem } from '../lib/cart'

const savingsByCurrency = (cart as unknown as Record<string, (i: CartItem[]) => Record<string, number>>).savingsByCurrency!

function line(id: number, price: number, compareAt: number | null, qty: number, currency = 'USD', isAvailable = true): CartItem {
  return {
    key: `s.com:${id}`, storeDomain: 's.com', storeName: 'S', currency, productUid: `s.com:${id}`,
    productHandle: `p${id}`, productTitle: `P${id}`, variantId: id, variantTitle: null, imageSrc: null,
    unitPriceCents: price, compareAtCents: compareAt, quantity: qty, isAvailable,
    previousUnitPriceCents: null, addedAt: 0,
  }
}

describe('eval t1: savingsByCurrency', () => {
  it('AC-1', () => expect(savingsByCurrency([line(1, 8000, 10000, 2)])).toEqual({ USD: 4000 }))
  it('AC-2', () => {
    const s = savingsByCurrency([line(1, 8000, null, 1), line(2, 8000, 7000, 1), line(3, 8000, 8000, 1), line(4, 900, 1000, 1)])
    expect(s).toEqual({ USD: 100 })
  })
  it('AC-3', () => expect(savingsByCurrency([line(1, 8000, 10000, 1, 'USD', false), line(2, 900, 1000, 1)])).toEqual({ USD: 100 }))
  it('AC-4', () => expect(savingsByCurrency([line(1, 900, 1000, 1, 'USD'), line(2, 500, 800, 2, 'EUR')])).toEqual({ USD: 100, EUR: 600 }))
  it('AC-5', () => expect(savingsByCurrency([])).toEqual({}))
})
