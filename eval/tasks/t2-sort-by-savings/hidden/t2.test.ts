import { expect, it } from 'vitest'
import { SORT_LABELS, type SortKey } from '../lib/catalogQuery'

// The behavior checks are the visible acceptance tests; this makes typecheck fail unless 'savings' is a real SortKey.
const key: SortKey = 'savings'

it('eval t2: savings is a real SortKey', () => expect(SORT_LABELS[key]).toBe('Biggest savings'))
