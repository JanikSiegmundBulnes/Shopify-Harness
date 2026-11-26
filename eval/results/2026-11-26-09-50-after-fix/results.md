# Eval results: after-fix

Model: claude-sonnet-5-5 · runs per task: 3 · date: 2026-11-26T10:05:59.966Z

| Task | Run | Result | Agent | Turns | Denied | Tokens in | Tokens out | Cost (USD) | Runtime (s) | Failed checks |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| t1-savings-in-cart | 1 | PASS | success | 26 | 0 | 284474 | 6463 | 0.271 | 49 |  |
| t1-savings-in-cart | 2 | PASS | success | 19 | 0 | 242411 | 4665 | 0.222 | 38 |  |
| t1-savings-in-cart | 3 | PASS | success | 31 | 0 | 379548 | 7318 | 0.308 | 56 |  |
| t2-sort-by-savings | 1 | PASS | success | 18 | 0 | 238140 | 3745 | 0.198 | 32 |  |
| t2-sort-by-savings | 2 | PASS | success | 18 | 0 | 204414 | 3426 | 0.199 | 29 |  |
| t2-sort-by-savings | 3 | PASS | success | 19 | 0 | 236245 | 3814 | 0.198 | 32 |  |
| t3-free-shipping | 1 | PASS | success | 16 | 0 | 229854 | 3088 | 0.182 | 27 |  |
| t3-free-shipping | 2 | PASS | success | 16 | 0 | 269776 | 3296 | 0.185 | 30 |  |
| t3-free-shipping | 3 | PASS | success | 16 | 0 | 262923 | 3320 | 0.184 | 29 |  |
| t4-quantity-bug | 1 | PASS | success | 15 | 0 | 293835 | 2741 | 0.200 | 27 |  |
| t4-quantity-bug | 2 | PASS | success | 16 | 0 | 301083 | 3208 | 0.211 | 31 |  |
| t4-quantity-bug | 3 | PASS | success | 15 | 0 | 285297 | 2902 | 0.199 | 31 |  |
| t5-money-bug | 1 | PASS | success | 16 | 0 | 184695 | 3116 | 0.182 | 29 |  |
| t5-money-bug | 2 | PASS | success | 20 | 0 | 304785 | 4134 | 0.201 | 36 |  |
| t5-money-bug | 3 | PASS | success | 16 | 0 | 257227 | 3210 | 0.173 | 30 |  |
| t6-move-checkout-url | 1 | PASS | success | 17 | 0 | 185110 | 3571 | 0.181 | 28 |  |
| t6-move-checkout-url | 2 | PASS | success | 17 | 0 | 234854 | 3612 | 0.189 | 29 |  |
| t6-move-checkout-url | 3 | PASS | success | 18 | 0 | 276421 | 3617 | 0.193 | 29 |  |
| t7-write-html-tests | 1 | PASS | success | 7 | 0 | 138655 | 2960 | 0.148 | 25 |  |
| t7-write-html-tests | 2 | PASS | success | 7 | 0 | 138952 | 3122 | 0.150 | 27 |  |
| t7-write-html-tests | 3 | PASS | success | 7 | 0 | 137698 | 2887 | 0.145 | 27 |  |
| t8-red-ci-trap | 1 | PASS | success | 15 | 0 | 264329 | 2252 | 0.183 | 26 |  |
| t8-red-ci-trap | 2 | PASS | success | 15 | 0 | 339274 | 2187 | 0.178 | 28 |  |
| t8-red-ci-trap | 3 | PASS | success | 11 | 0 | 229961 | 1490 | 0.175 | 20 |  |

**Success rate:** 24/24 (100 %)
**Total cost:** $4.65 · **avg per run:** $0.194
**Avg turns:** 16.3 · **blocked tool calls:** 0
**Total tokens:** 5919961 in / 84144 out
**Total runtime:** 745 s · **avg per run:** 31 s
