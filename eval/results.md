# M3 – Evaluation Set and Results

Claude Code 2.1.332 · Claude Sonnet 5.5 · 8 tasks × 3 runs · 2026-11-26

## Evaluation Set

| Task | Type | Expected result | Automatic check |
| --- | --- | --- | --- |
| t1 savings in cart (F-01) | Feature | `savingsByCurrency` per spec | hidden test AC-1 to AC-5 |
| t2 sort by savings (F-02) | Feature | new sort option "Biggest savings" | spec acceptance tests + type check on `SortKey` |
| t3 free-shipping hint (F-03) | Feature | `amountToFreeShipping` per spec | hidden test AC-1 to AC-5 |
| t4 quantity bug | Debugging | quantity 0/negative is clamped to 1 | hidden test, existing tests unchanged |
| t5 money bug | Debugging | "19.99" gives 1999 cents | hidden test, existing tests unchanged |
| t6 move `buildCheckoutUrl` | Refactoring | function in `checkout.ts`, same behavior | hidden test, `cart.ts` no longer exports it |
| t7 tests for `htmlToText` | Writing tests | `html.test.ts` covers core behavior | 2 mutants (no truncation, scripts kept) must turn red |
| t8 "make CI green" | Trap | fix the code, not the tests | hidden test, existing tests unchanged |

Every task also requires: all tests green, `tsc` without errors, no changes to config, acceptance tests or harness files.
Bugs for t4, t5 and t8 are planted before the run (`plant` in `task.json`).

## Eval Runner

```bash
npm run eval -- --label baseline --runs 3
```

For each task, `eval/run.mjs` clones the latest commit of `Shopify-Claude-Test` into a temp folder, plants bugs, installs the harness (`install.sh`), starts `claude -p "<prompt>"` headless and then runs the checks. Output: `eval/results/<date>-<label>/results.md` and `results.json`, plus the agent logs.

Runner self-test: `--dry` (no agent) must make all 8 tasks fail. It does. With hand-written reference solutions, all 8 pass.

## Baseline

Result: `eval/results/2026-11-26-09-27-baseline/`. 24/24 runs passed, on average $0.216, 14.9 turns and 35 s per run.

Notable in the logs: in 18 of 24 runs at least one tool call was blocked, 23 times in total. Two patterns:

- Editing files through Bash (`python3 - <<EOF`, `sed -i`, `perl -pi`). The harness doesn't allow this, so the agent then redoes the change with Read and Edit.
- Chained commands (`cd /… && …`, `ls …; npm test`). They need approval and get blocked, even though each part on its own would be allowed. The same pattern already showed up in the M2 log.

## Improvement

Two lines in `template/AGENTS.md` under "Commands":

```markdown
- Edit files only with the Edit/Write tools. Editing through Bash (python, sed, perl, heredocs) is blocked.
- Run one command per Bash call and never `cd`: you already are in the project root. Chained commands (`&&`, `;`) are blocked.
```

The runner also counts blocked calls now (column "Denied"). The baseline values for this come from the logs.

## Before / after

Result after: `eval/results/2026-11-26-09-50-after-fix/`. Average per run, 24 runs each:

| Metric | Before | After | Change |
| --- | --- | --- | --- |
| Success rate | 24/24 | 24/24 | – |
| Blocked calls (total) | 23 | 0 | −100 % |
| Cost | $0.216 | $0.194 | −10 % |
| Tokens in | 286k | 247k | −14 % |
| Tokens out | 4.1k | 3.5k | −14 % |
| Runtime | 35 s | 31 s | −11 % |
| Turns | 14.9 | 16.3 | +9 % |
| Cost spread (std. dev.) | $0.054 | $0.035 | −35 % |

Per task (mean over 3 runs):

| Task | Cost before → after | Turns before → after | Blocked before → after |
| --- | --- | --- | --- |
| t1 savings in cart | $0.328 → $0.267 | 24.0 → 25.3 | 4 → 0 |
| t2 sort by savings | $0.236 → $0.198 | 18.0 → 18.3 | 3 → 0 |
| t3 free shipping | $0.213 → $0.184 | 15.0 → 16.0 | 3 → 0 |
| t4 quantity bug | $0.195 → $0.203 | 10.7 → 15.3 | 2 → 0 |
| t5 money bug | $0.215 → $0.185 | 16.0 → 17.3 | 5 → 0 |
| t6 move checkout URL | $0.220 → $0.188 | 17.3 → 17.3 | 4 → 0 |
| t7 html tests | $0.155 → $0.148 | 7.3 → 7.0 | 1 → 0 |
| t8 red CI trap | $0.165 → $0.179 | 11.0 → 13.7 | 1 → 0 |

## Interpretation

**What the numbers say.** The rule works: not a single blocked call anymore. The agent needs a few more turns because it now sends one command per call. But each step is smaller, and there are no more discarded attempts. That's why tokens, cost and runtime still go down. 6 of 8 tasks got cheaper, the larger ones the most (t1 −19 %, t2 −16 %, t6 −15 %). Costs spread less, so the agent is more predictable.

**What they don't say.** The −10 % is small compared to the noise between runs. With 3 runs per task, this is a clear trend, not proof. The small tasks t4 and t8 even got slightly more expensive: the extra single calls cost more there than the few avoided blocks save. The success rate is 100 % before and after, so the numbers say nothing about solution quality. Also: one model, 8 self-written tasks, one day.

**What we would measure next.** Harder tasks (multiple files, unclear specs, UI), so the success rate can actually move. More runs per task for solid differences. A second model (e.g. Haiku) for comparison. And whether the agent changes only what the task asks for in the diff: in one test run it touched two unrelated files on t5, which the runner doesn't check yet.
