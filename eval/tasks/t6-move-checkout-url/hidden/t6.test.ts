import { expect, it } from 'vitest'
import * as cart from '../lib/cart'
import { buildCheckoutUrl } from '../lib/checkout'

it('eval t6: buildCheckoutUrl lives in checkout.ts and behaves the same', () => {
  expect(buildCheckoutUrl('kith.com', [{ variantId: 1, quantity: 2 }, { variantId: 3, quantity: 500 }])).toBe(
    'https://kith.com/cart/1:2,3:99')
  expect('buildCheckoutUrl' in cart).toBe(false)
})
