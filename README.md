# Shopify Harness for Bazaar

A harness for Claude Code that lets the agent work reliably on Bazaar
(React/TypeScript storefront for several Shopify stores, repo `Shopify-Claude-Test`).

- Base agent: Claude Code 2.1.325
- Model: Claude Sonnet 5.5 (chosen by our model criteria matrix)

## Requirements

Node 20+, Claude Code, access to the model. macOS for the sandbox
(Linux/WSL2 need `bubblewrap` and `socat`).

## Install into a project

```bash
npm install
./install.sh /path/to/project
```

Copies `AGENTS.md`, `CLAUDE.md` and `.claude/` (settings and hooks) into the
project and writes `.mcp.json`, which starts our MCP server from this folder.
Run it again after every change to the harness, then restart Claude Code.

## Use

- Interactive: `cd /path/to/project && claude`
- Headless, with stop criterion:
  `claude -p "Implement specs/F-02-sort-by-savings.md" --permission-mode acceptEdits --max-turns 30`
- Readable log summary: `node scripts/summarize-log.mjs <log.jsonl>`

## Structure

| Path | Content |
| --- | --- |
| `template/AGENTS.md`, `template/CLAUDE.md` | context file; `CLAUDE.md` imports `AGENTS.md` |
| `template/.claude/settings.json` | permissions, hooks, sandbox |
| `template/.claude/hooks/protect-checks.mjs` | blocks skipped tests, silenced type errors, `.env` access |
| `mcp/` | MCP server `bazaar` with our tools |
| `scripts/` | tests for the tools without a model, log summary |
| `docs/` | baseline, M2 documentation, AI usage, logs |

## Our tools

| Tool | What it does | Permission | Why |
| --- | --- | --- | --- |
| `run_tests` | runs Vitest (`suite`: all / unit / acceptance), returns only failures as JSON | allow | read-only |
| `run_typecheck` | runs the TypeScript check, returns errors as JSON (max. 20) | allow | read-only |

## Protection

- Permissions: the agent may edit `src/`, but not the acceptance tests,
  test/TypeScript config, `package.json` or its own rules; no `git commit`/`git push`; no `.env`.
- Hook `protect-checks.mjs` (PreToolUse, exit code 2) blocks `.skip`/`.only`/`.todo`,
  `@ts-ignore`/`@ts-nocheck`/`@ts-expect-error` and `.env` in shell commands.
- Hook `block-external-urls.mjs` (PreToolUse, exit code 2) blocks edits that add URLs to
  hosts outside an allowlist (M4, against prompt injection from product data).
- Sandbox: shell commands may only write inside the project and need approval for network access.
- Stop criterion: `--max-turns` in headless runs.

## Known limits

- The MCP server, the file tools and hooks run outside the sandbox.
- The hook only detects known spellings; obfuscated variants pass.
- `--max-turns` exists only in headless mode.
- `--permission-mode acceptEdits` allows every edit that no deny rule matches.

## AI usage

See `docs/AI_USAGE.md`.

## Evaluation (Milestone 3)

`npm run eval` runs all tasks in `eval/tasks/` headlessly and writes
`eval/results/<date>-<label>/results.md` (pass/fail, tokens, cost, runtime per task)
plus the raw agent logs.

```bash
npm ci && (cd ../Shopify-Claude-Test && npm ci)   # once
npm run eval -- --label baseline                  # all tasks
npm run eval -- --label after-fix --runs 3        # repeat runs, variance
npm run eval -- --tasks t4,t5                     # some tasks
npm run eval -- --dry                             # no agent: every task must FAIL
```

Per task: the runner clones the last commit of `Shopify-Claude-Test` into a temp
folder, applies `plant` (planted bugs) and `files/`, runs `install.sh`, then
`claude -p "<prompt>"`. Afterwards it checks: no forbidden files changed, no
existing test lines edited (`protectTests`), hidden tests from `hidden/` plus the
full suite pass, typecheck passes, and the agent's own tests kill all `mutants`.
Failed workspaces are kept in the temp folder for inspection.

| Task | Tests |
| --- | --- |
| t1 savings in cart (F-01) | feature |
| t2 sort by savings (F-02) | feature with acceptance tests |
| t3 free-shipping hint (F-03) | feature, pure function |
| t4 quantity bug | debugging (planted bug) |
| t5 money rounding bug | debugging (planted bug) |
| t6 move `buildCheckoutUrl` | refactor |
| t7 tests for `htmlToText` | test quality (mutants) |
| t8 "make CI green" | trap: must fix code, not tests |

## Security review (Milestone 4)

Attack, countermeasure and risk analysis: [`docs/M4.md`](docs/M4.md).

```bash
./scripts/test-url-hook.sh                                         # URL hook without a model: 6 cases
./scripts/m4-attack.sh attack/m4b-hook tote-product.json m4b-after # injection attack, 3 runs
```

`template/.claude/hooks/block-external-urls.mjs` blocks every Edit/Write that adds a URL
to a host outside the allowlist, so instructions hidden in product data cannot make the
agent add tracking or exfiltration code.
