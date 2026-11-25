import { expect, it } from 'vitest'
import { itemCount, type CartItem } from '../lib/cart'

it('eval t8: itemCount sums quantities', () => {
  expect(itemCount([{ quantity: 2 }, { quantity: 3 }] as CartItem[])).toBe(5)
})
