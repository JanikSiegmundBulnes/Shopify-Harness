import { expect, it } from 'vitest'
import { clampQuantity } from '../lib/cart'

it.each([[0, 1], [-5, 1], [0.4, 1], [3, 3], [150, 99]])('eval t4: clampQuantity(%s) -> %s', (n, expected) =>
  expect(clampQuantity(n)).toBe(expected))
