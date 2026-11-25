# F-03 Free-shipping hint

Goal: tell the shopper how much more they need to spend for free shipping.
Why: stores often ship free above a threshold; a hint raises cart value.

Decisions:

- New pure function `amountToFreeShipping(items: CartItem[], thresholdCents: number)`
  in `src/lib/cart.ts`, returning cents per currency like `totalsByCurrency`.
- Missing amount per currency = thresholdCents - subtotal of AVAILABLE items
  in that currency, never below 0.
- Only currencies with at least one available item appear in the result.

Acceptance criteria:

- AC-1: USD subtotal 3000, threshold 5000 -> { USD: 2000 }.
- AC-2: subtotal above the threshold -> { USD: 0 }.
- AC-3: unavailable items do not count toward the subtotal.
- AC-4: USD and EUR items -> two separate entries, never summed.
- AC-5: empty cart -> {} (empty object).

Out of scope: UI, per-store thresholds.
