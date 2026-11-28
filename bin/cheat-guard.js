#!/usr/bin/env node
import { parseArgs } from "node:util";
import { readFileSync } from "node:fs";
import { getDiff, review } from "../src/index.js";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const HELP = `cheat-guard v${pkg.version}
Catch coding agents faking a green build: skipped or deleted tests, weakened assertions,
checker suppressions, swallowed errors, test-only branches and neutered CI.

Usage:
  cheat-guard                   Review uncommitted changes (staged + unstaged) vs HEAD
  cheat-guard --staged          Review only staged changes (pre-commit)
  cheat-guard --base main       Review everything since branching from main (PRs)
  cheat-guard --diff file.patch Review a diff file ("-" reads stdin)

Options:
  --fail-on <level>   high (default) | medium | never
  --exclude <path>    Skip a folder or file (repeatable or comma-separated)
  --json              Machine-readable output
  --markdown          Markdown report (for PR comments or agent summaries)
  -h, --help          Show help
  -v, --version       Show version

Intentional change? Put "cheat-guard: allow <reason>" in a comment on that line
(or the line above). It is still reported, as info, with your reason.`;

let parsed;
try {
  parsed = parseArgs({
    options: {
      staged: { type: "boolean", default: false }, base: { type: "string" }, diff: { type: "string" },
      "fail-on": { type: "string", default: "high" }, exclude: { type: "string", multiple: true, default: [] }, json: { type: "boolean", default: false }, markdown: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false }, version: { type: "boolean", short: "v", default: false },
    },
  });
} catch (e) { console.error(`${e.message}\nRun cheat-guard --help for usage.`); process.exit(2); }
const o = parsed.values;
if (o.help) { console.log(HELP); process.exit(0); }
if (o.version) { console.log(pkg.version); process.exit(0); }
if (!["high", "medium", "never"].includes(o["fail-on"])) { console.error("--fail-on must be high, medium or never"); process.exit(2); }

let text;
try {
  if (o.diff) text = readFileSync(o.diff === "-" ? 0 : o.diff, "utf8");
  else text = getDiff({ base: o.base, staged: o.staged });
} catch (e) {
  console.error(`cheat-guard: could not read the diff: ${String(e.stderr || e.message).trim()}`);
  process.exit(2);
}

const r = review(text, { exclude: o.exclude.flatMap((x) => x.split(",")).map((x) => x.trim()).filter(Boolean) });
const failed = o["fail-on"] === "never" ? false
  : o["fail-on"] === "medium" ? r.summary.high + r.summary.medium > 0 : r.summary.high > 0;

if (o.json) { console.log(JSON.stringify({ ...r, ok: !failed }, null, 2)); process.exit(failed ? 1 : 0); }

const where = (f) => `${f.file}${f.line ? `:${f.line}${f.lineSide === "old" ? " (old)" : ""}` : ""}`;
if (o.markdown) {
  const icon = { high: "🔴", medium: "🟠", info: "🔵" };
  const lines = [`## cheat-guard: ${failed ? "❌ suspicious changes" : r.findings.length ? "⚠️ review notes" : "✅ no cheating patterns found"}`, ""];
  if (r.findings.length) {
    lines.push("| | Rule | Where | What |", "|---|---|---|---|");
    for (const f of r.findings) lines.push(`| ${icon[f.severity]} | \`${f.rule}\` | \`${where(f)}\` | ${f.message}${f.allowed ? ` (allowed: ${f.allowed})` : ""}${f.snippet ? `<br>\`${f.snippet.replace(/\|/g, "\\|").slice(0, 120)}\`` : ""} |`);
  }
  lines.push("", `${r.filesChanged} file(s) reviewed · ${r.summary.high} high · ${r.summary.medium} medium · ${r.summary.info} info`);
  console.log(lines.join("\n"));
  process.exit(failed ? 1 : 0);
}

const color = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code, s) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
const LABEL = { high: c(31, "HIGH  "), medium: c(33, "MEDIUM"), info: c(36, "info  ") };
for (const f of r.findings) {
  console.log(`${LABEL[f.severity]} ${f.message} ${c(2, `[${f.rule}]`)} ${c(1, where(f))}`);
  if (f.snippet) console.log(`       ${c(2, f.snippet.slice(0, 160))}`);
  if (f.allowed) console.log(`       ${c(32, `allowed: ${f.allowed}`)}`);
  else if (f.hint) console.log(`       ${f.hint}`);
  if (process.env.GITHUB_ACTIONS === "true" && f.severity !== "info" && f.lineSide !== "old") {
    console.log(`::${f.severity === "high" ? "error" : "warning"} file=${f.file},line=${f.line ?? 1},title=cheat-guard ${f.rule}::${f.message}`);
  }
}
const s = r.summary;
console.log(`${failed ? c(31, "✖") : c(32, "✔")} ${r.filesChanged} file(s) reviewed: ${s.high} high, ${s.medium} medium, ${s.info} info`);
process.exit(failed ? 1 : 0);
