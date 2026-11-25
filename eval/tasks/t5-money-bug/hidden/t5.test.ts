import { expect, it } from 'vitest'
import { parseMoneyToCents } from '../lib/money'

it.each([['19.99', 1999], ['0.29', 29], ['1.15', 115], ['4.35', 435], ['25.00', 2500], ['-1', null]] as const)(
  'eval t5: parseMoneyToCents(%s) -> %s', (input, expected) => expect(parseMoneyToCents(input)).toBe(expected))
