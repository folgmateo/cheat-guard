import { execFileSync } from "node:child_process";
import { parseDiff } from "./diff.js";
import { check } from "./rules.js";

export { parseDiff, check };

function git(args, cwd) {
  // quotePath=false: keep non-ASCII file names readable so path-based rules (tests/, CI) still match
  return execFileSync("git", ["-c", "core.quotePath=false", ...args], { cwd, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
}

/**
 * Get the diff to review.
 * - base: compare HEAD (plus working tree unless `committedOnly`) with the merge-base of `base`
 * - staged: only staged changes
 * - default: everything not committed yet (staged + unstaged) vs HEAD
 */
export function getDiff({ cwd = process.cwd(), base, staged = false } = {}) {
  const common = ["--no-color", "--no-ext-diff", "-M", "--unified=3"];
  if (base) {
    const mergeBase = git(["merge-base", base, "HEAD"], cwd).trim();
    return git(["diff", ...common, mergeBase], cwd);
  }
  if (staged) return git(["diff", "--cached", ...common], cwd);
  let hasHead = true;
  try { git(["rev-parse", "--verify", "HEAD"], cwd); } catch { hasHead = false; }
  return hasHead ? git(["diff", ...common, "HEAD"], cwd) : git(["diff", "--cached", ...common], cwd);
}

/** Review a diff text and summarize. `exclude`: path prefixes to skip (fixtures, vendored code). */
export function review(diffText, { exclude = [] } = {}) {
  const prefixes = exclude.map((p) => p.replace(/^\.\//, "").replace(/\/?$/, "/"));
  const files = parseDiff(diffText).filter((f) => !prefixes.some((p) => `${f.path}/`.startsWith(p) || f.path.startsWith(p)));
  const findings = check(files);
  const n = (s) => findings.filter((f) => f.severity === s).length;
  return { filesChanged: files.length, findings, summary: { high: n("high"), medium: n("medium"), info: n("info") } };
}
