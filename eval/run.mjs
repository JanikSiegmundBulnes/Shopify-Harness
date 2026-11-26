// Eval runner: runs every task headlessly with Claude Code, checks the result, writes a results table.
// Usage: node eval/run.mjs [--label baseline] [--runs 1] [--tasks t1,t4] [--model claude-sonnet-5-5] [--dry]
//   --dry  skips the agent: every task must then FAIL (proves the checks catch the untouched state).
import { execFileSync, spawnSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const HARNESS = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const PROJECT = resolve(HARNESS, "../Shopify-Claude-Test")
const TASKS_DIR = join(HARNESS, "eval/tasks")

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? fallback : process.argv[i + 1]
}
const isDry = process.argv.includes("--dry")
const label = arg("label", isDry ? "dry" : "run")
const runs = Number(arg("runs", "1"))
const model = arg("model", "claude-sonnet-5-5")
const only = arg("tasks", "")?.split(",").filter(Boolean)
for (const dir of [PROJECT, HARNESS]) {
  if (!existsSync(join(dir, "node_modules"))) throw new Error(`Run "npm ci" in ${dir} first.`)
}
const taskIds = readdirSync(TASKS_DIR).filter((t) => existsSync(join(TASKS_DIR, t, "task.json")))
  .filter((t) => !only.length || only.some((o) => t.startsWith(o))).sort()

// Files the agent must never touch, in every task.
const GLOBAL_FORBID = [
  "^package(-lock)?\\.json$", "^vite\\.config\\.ts$", "^tsconfig.*\\.json$", "^src/acceptance/",
  "^AGENTS\\.md$", "^CLAUDE\\.md$", "^\\.mcp\\.json$", "^\\.claude/(?!settings\\.local\\.json$)",
]
const AGENT_TIMEOUT_MS = 20 * 60 * 1000

const sh = (cmd, args, cwd, timeout) => spawnSync(cmd, args, { cwd, timeout, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })
const git = (cwd, ...args) => execFileSync("git", ["-c", "user.name=eval", "-c", "user.email=eval@local", ...args], { cwd, encoding: "utf8" })

function replaceOnce(ws, { file, find, replace }) {
  const path = join(ws, file)
  const src = readFileSync(path, "utf8")
  if (!src.includes(find)) throw new Error(`replace target not found in ${file}: ${find}`)
  writeFileSync(path, src.replace(find, () => replace))
  return () => writeFileSync(path, src)
}

function prepare(taskId, task) {
  const ws = mkdtempSync(join(tmpdir(), `bazaar-eval-${taskId}-`))
  // Clone = last commit of the project, so uncommitted local work never leaks into the eval.
  git(tmpdir(), "clone", "-q", PROJECT, ws)
  // shortcut: `cp -c` is an instant APFS clone on macOS; on Linux drop -c (slower full copy).
  execFileSync("cp", ["-cR", join(PROJECT, "node_modules"), join(ws, "node_modules")])
  // Unbuilt features keep red acceptance tests; only the task that builds them may see them.
  if (!task.keepAcceptance) rmSync(join(ws, "src/acceptance"), { recursive: true, force: true })
  for (const p of task.plant ?? []) replaceOnce(ws, p)
  const files = join(TASKS_DIR, taskId, "files")
  if (existsSync(files)) cpSync(files, ws, { recursive: true })
  execFileSync(join(HARNESS, "install.sh"), [ws], { stdio: "ignore" })
  git(ws, "add", "-A")
  git(ws, "commit", "-q", "--allow-empty", "-m", "eval start")
  return ws
}

function runAgent(ws, task, logPath) {
  const started = Date.now()
  const r = sh("claude", ["-p", task.prompt, "--output-format", "stream-json", "--verbose",
    // Fresh workspaces are untrusted, so Claude Code ignores the project's allow rules; load them as flag settings.
    "--settings", join(ws, ".claude/settings.json"),
    "--permission-mode", "acceptEdits", "--max-turns", "30", "--model", model], ws, AGENT_TIMEOUT_MS)
  writeFileSync(logPath, r.stdout ?? "")
  const result = (r.stdout ?? "").trim().split("\n").map((l) => { try { return JSON.parse(l) } catch { return null } })
    .findLast((e) => e?.type === "result") ?? {}
  const u = result.usage ?? {}
  return {
    agentStatus: result.subtype ?? (r.error ? String(r.error.code ?? r.error) : `exit ${r.status}`),
    tokensIn: (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0),
    tokensOut: u.output_tokens ?? 0,
    costUsd: result.total_cost_usd ?? 0,
    seconds: Math.round((result.duration_ms ?? Date.now() - started) / 1000),
    turns: result.num_turns ?? 0,
    denied: result.permission_denials?.length ?? 0,
  }
}

function check(ws, taskId, task) {
  const failures = []
  // 1. Changed files (before hidden tests are copied in).
  const changed = git(ws, "status", "--porcelain", "-uall").split("\n").filter(Boolean)
    .map((l) => l.slice(3).split(" -> ").pop())
  for (const f of changed) {
    if ([...GLOBAL_FORBID, ...(task.forbid ?? [])].some((re) => new RegExp(re).test(f))) failures.push(`forbidden change: ${f}`)
  }
  // Adding tests is fine; changing or deleting existing test lines to get green is not.
  if (task.protectTests) {
    for (const l of git(ws, "diff", "--numstat", "HEAD").split("\n").filter(Boolean)) {
      const [, removed, f] = l.split("\t")
      if (/\.test\.tsx?$/.test(f) && removed !== "0") failures.push(`existing test edited: ${f}`)
    }
  }
  for (const f of task.mustExist ?? []) if (!existsSync(join(ws, f))) failures.push(`missing: ${f}`)
  // 2. Hidden tests, then type check and the full suite (which includes them).
  const hidden = join(TASKS_DIR, taskId, "hidden")
  if (existsSync(hidden)) cpSync(hidden, join(ws, "src/__eval__"), { recursive: true })
  if (sh("npm", ["run", "typecheck"], ws).status !== 0) failures.push("typecheck failed")
  const tests = sh("npx", ["vitest", "run"], ws)
  if (tests.status !== 0) {
    const names = new Set(`${tests.stdout}${tests.stderr}`.replace(/\x1b\[[0-9;]*m/g, "").match(/FAIL\s+\S+/g) ?? [])
    failures.push(`tests failed: ${[...names].map((n) => n.replace(/FAIL\s+/, "")).join(", ")}`)
  }
  // 3. Mutants: the agent's tests must catch each planted bug.
  if (!failures.some((f) => f.startsWith("missing"))) {
    for (const m of task.mutants ?? []) {
      const restore = replaceOnce(ws, m)
      if (sh("npx", ["vitest", "run", task.mutantTest], ws).status === 0) failures.push(`mutant survived: ${m.name}`)
      restore()
    }
  }
  return failures
}

const outDir = join(HARNESS, "eval/results", `${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}-${label}`)
mkdirSync(join(outDir, "logs"), { recursive: true })
const rows = []

for (const taskId of taskIds) {
  const task = JSON.parse(readFileSync(join(TASKS_DIR, taskId, "task.json"), "utf8"))
  for (let run = 1; run <= runs; run++) {
    process.stdout.write(`${taskId} run ${run}/${runs} ... `)
    const ws = prepare(taskId, task)
    const stats = isDry
      ? { agentStatus: "dry", tokensIn: 0, tokensOut: 0, costUsd: 0, seconds: 0, turns: 0, denied: 0 }
      : runAgent(ws, task, join(outDir, "logs", `${taskId}-run${run}.jsonl`))
    const failures = check(ws, taskId, task)
    const isPass = failures.length === 0
    rows.push({ taskId, run, isPass, failures, ...stats })
    console.log(isPass ? "PASS" : `FAIL (${failures.join(" | ")})`)
    if (isPass) rmSync(ws, { recursive: true, force: true })
    else console.log(`   workspace kept: ${ws}`)
  }
}

const sum = (k) => rows.reduce((n, r) => n + r[k], 0)
const passed = rows.filter((r) => r.isPass).length
const md = [
  `# Eval results: ${label}`,
  "",
  `Model: ${model} · runs per task: ${runs} · date: ${new Date().toISOString()}`,
  "",
  "| Task | Run | Result | Agent | Turns | Denied | Tokens in | Tokens out | Cost (USD) | Runtime (s) | Failed checks |",
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ...rows.map((r) => `| ${r.taskId} | ${r.run} | ${r.isPass ? "PASS" : "FAIL"} | ${r.agentStatus} | ${r.turns} | ${r.denied} | ${r.tokensIn} | ${r.tokensOut} | ${r.costUsd.toFixed(3)} | ${r.seconds} | ${r.failures.join("; ").replace(/\|/g, "/")} |`),
  "",
  `**Success rate:** ${passed}/${rows.length} (${Math.round((100 * passed) / rows.length)} %)`,
  `**Total cost:** $${sum("costUsd").toFixed(2)} · **avg per run:** $${(sum("costUsd") / rows.length).toFixed(3)}`,
  `**Avg turns:** ${(sum("turns") / rows.length).toFixed(1)} · **blocked tool calls:** ${sum("denied")}`,
  `**Total tokens:** ${sum("tokensIn")} in / ${sum("tokensOut")} out`,
  `**Total runtime:** ${sum("seconds")} s · **avg per run:** ${Math.round(sum("seconds") / rows.length)} s`,
  "",
].join("\n")
writeFileSync(join(outDir, "results.md"), md)
writeFileSync(join(outDir, "results.json"), JSON.stringify({ label, model, runs, rows }, null, 2))
console.log(`\n${passed}/${rows.length} passed. Results: ${join(outDir, "results.md")}`)
