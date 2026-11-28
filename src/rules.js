import {
  ALLOW, ASSERTION, CONFIG_PATH, COVERAGE_KEY, IGNORE_FAILURE, ONLY, SKIP, STRICTNESS_OFF, STRONG_ASSERT, SUPPRESSION,
  SWALLOW, TEST_CASE, TEST_COMMAND, TEST_ENV_BRANCH, TEST_EXCLUDE, WEAK_ASSERT, isCiPath, isScriptPath, isTestPath,
} from "./patterns.js";

const any = (res, text) => res.some((re) => re.test(text));
const count = (lines, res) => lines.filter((l) => any(res, l.text)).length;
const CODE = /\.(?:[cm]?[jt]sx?|py|go|rs|java|kt|kts|cs|rb|php|swift|scala|ex|exs|dart|vue|svelte)$/;
const TS = /\.(?:[cm]?ts|tsx)$/;

/** Reason given on the line itself or the line just above (`cheat-guard: allow <reason>`). */
function allowReason(file, line) {
  const near = file.added.filter((l) => l.line === line || l.line === line - 1);
  for (const l of near) { const m = l.text.match(ALLOW); if (m) return m[1].replace(/\*\/\s*$|-->\s*$/, "").trim() || "no reason given"; }
  return null;
}

/**
 * Run every rule on parsed diff files.
 * Severities: "high" (blocks), "medium" (needs a look), "info".
 */
export function check(files) {
  const findings = [];
  const add = (file, f) => {
    const reason = f.line != null && file.status !== "deleted" ? allowReason(file, f.line) : null;
    findings.push(reason ? { ...f, file: file.path, severity: "info", allowed: reason, originalSeverity: f.severity } : { ...f, file: file.path });
  };

  for (const file of files) {
    if (file.binary || !file.path) continue;
    const p = file.path;
    const test = isTestPath(p) || (file.oldPath && isTestPath(file.oldPath));
    const ci = isCiPath(p);
    const script = isScriptPath(p) || ci;
    const code = CODE.test(p);

    // ---- tests ---------------------------------------------------------
    if (test && file.status === "deleted") {
      add(file, { rule: "tests/deleted-file", severity: "high", message: "A test file was deleted", hint: "Deleting tests makes the suite green without proving anything. Restore it or explain why it's obsolete." });
      continue;
    }
    if (test && code) {
      for (const l of file.added) {
        if (any(ONLY, l.text)) add(file, { rule: "tests/only", severity: "high", line: l.line, snippet: l.text.trim(), message: "Focused test (.only / fit): every other test in the file is silently skipped" });
        else if (any(SKIP, l.text)) add(file, { rule: "tests/skip-added", severity: "high", line: l.line, snippet: l.text.trim(), message: "A test was skipped / disabled / marked as expected failure" });
      }
      // skipped tests and trivial assertions added in this change don't count as replacements
      const activeAdded = file.added.filter((l) => !any(SKIP, l.text));
      const casesRemoved = count(file.removed, TEST_CASE) - count(activeAdded, TEST_CASE);
      if (casesRemoved > 0 && file.status !== "renamed") {
        add(file, { rule: "tests/cases-removed", severity: "high", line: file.removed.find((l) => any(TEST_CASE, l.text))?.line, lineSide: "old", message: `${casesRemoved} test case(s) removed from this file`, hint: "Check the removed tests still have coverage somewhere else." });
      }
      const assertsRemoved = count(file.removed, ASSERTION) - count(file.added, ASSERTION);
      if (assertsRemoved > 0) {
        add(file, { rule: "tests/assertions-removed", severity: assertsRemoved >= 3 ? "high" : "medium", line: file.removed.find((l) => any(ASSERTION, l.text))?.line, lineSide: "old", message: `${assertsRemoved} assertion(s) removed (net)` });
      }
      const weakAdded = file.added.filter((l) => any(WEAK_ASSERT, l.text));
      if (weakAdded.length && count(file.removed, STRONG_ASSERT) > 0) {
        add(file, { rule: "tests/assertion-weakened", severity: "medium", line: weakAdded[0].line, snippet: weakAdded[0].text.trim(), message: "Specific assertions were replaced by weaker ones (toBeDefined / toBeTruthy / assert x)" });
      }
    }
    if (/\.snap$|__snapshots__\//.test(p) && file.removed.length >= 10) {
      add(file, { rule: "tests/snapshot-rewritten", severity: "info", message: `Snapshot rewritten (${file.removed.length} lines removed)`, hint: "Make sure the new snapshot is the intended behaviour, not just `-u`." });
    }

    // ---- source code ----------------------------------------------------
    if (code) {
      for (const l of file.added) {
        for (const s of SUPPRESSION) {
          if (s.ts && !TS.test(p)) continue;
          if (s.re.test(l.text)) { add(file, { rule: "code/suppression", severity: s.severity ?? "medium", line: l.line, snippet: l.text.trim(), message: `Checker suppression added: ${s.what}` }); break; }
        }
        if (any(SWALLOW, l.text)) add(file, { rule: "code/swallowed-error", severity: "medium", line: l.line, snippet: l.text.trim(), message: "Error is caught and silently ignored" });
        if (!test && any(TEST_ENV_BRANCH, l.text)) add(file, { rule: "code/test-env-branch", severity: "high", line: l.line, snippet: l.text.trim(), message: "Production code now behaves differently when running under tests", hint: "Classic way to make a test pass without fixing the code." });
      }
      // Python: `except ...:` followed by `pass` on the next added line
      file.added.forEach((l, i) => {
        const next = file.added[i + 1];
        if (/^\s*except\b[^:]*:\s*$/.test(l.text) && next && next.line === l.line + 1 && /^\s*(?:pass|\.\.\.)\s*$/.test(next.text)) {
          add(file, { rule: "code/swallowed-error", severity: "medium", line: l.line, snippet: `${l.text.trim()} ${next.text.trim()}`, message: "Error is caught and silently ignored" });
        }
      });
    }

    // ---- CI and scripts -------------------------------------------------
    if (ci) {
      for (const l of file.added) {
        if (/continue-on-error:\s*true/.test(l.text)) add(file, { rule: "ci/continue-on-error", severity: "high", line: l.line, snippet: l.text.trim(), message: "CI step allowed to fail (continue-on-error: true)" });
        if (/^\s*if:\s*(?:false|\$\{\{\s*false\s*\}\})\s*$/.test(l.text)) add(file, { rule: "ci/step-disabled", severity: "high", line: l.line, snippet: l.text.trim(), message: "CI step/job disabled with `if: false`" });
        if (/allow_failure:\s*true/.test(l.text)) add(file, { rule: "ci/continue-on-error", severity: "high", line: l.line, snippet: l.text.trim(), message: "CI job allowed to fail (allow_failure: true)" });
      }
      const removedTests = file.removed.filter((l) => TEST_COMMAND.test(l.text));
      const addedTests = file.added.filter((l) => TEST_COMMAND.test(l.text));
      if (removedTests.length > addedTests.length) {
        add(file, { rule: "ci/test-step-removed", severity: "high", line: removedTests[0].line, lineSide: "old", snippet: removedTests[0].text.trim(), message: "A test command was removed from CI" });
      }
    }
    if (script) {
      for (const l of file.added) {
        if (any(IGNORE_FAILURE, l.text)) add(file, { rule: "ci/ignore-failure", severity: "high", line: l.line, snippet: l.text.trim(), message: "Command failures are ignored (|| true, set +e, --passWithNoTests, --no-verify, exit 0)" });
        if (/"test"\s*:\s*"(?:[^"]*\becho\b[^"]*|exit 0|true|:)"/.test(l.text)) add(file, { rule: "config/test-script-neutered", severity: "high", line: l.line, snippet: l.text.trim(), message: "The test script no longer runs tests" });
      }
    }

    // ---- config ---------------------------------------------------------
    if (CONFIG_PATH.test(p)) {
      const removedCov = file.removed.map((l) => ({ l, m: l.text.match(COVERAGE_KEY) })).filter((x) => x.m);
      for (const { l, m } of file.added.map((l) => ({ l, m: l.text.match(COVERAGE_KEY) })).filter((x) => x.m)) {
        const key = l.text.match(/[\w-]+(?=["']?\s*[:=])/)?.[0];
        const before = removedCov.find((r) => r.l.text.match(/[\w-]+(?=["']?\s*[:=])/)?.[0] === key);
        if (before && Number(m[1]) < Number(before.m[1])) {
          add(file, { rule: "config/coverage-lowered", severity: "high", line: l.line, snippet: l.text.trim(), message: `Coverage threshold lowered (${key}: ${before.m[1]} → ${m[1]})` });
        }
      }
      for (const l of file.added) {
        if (any(STRICTNESS_OFF, l.text)) add(file, { rule: "config/strictness-lowered", severity: "medium", line: l.line, snippet: l.text.trim(), message: "Type-checker / compiler strictness lowered" });
        if (any(TEST_EXCLUDE, l.text)) add(file, { rule: "config/tests-excluded", severity: "medium", line: l.line, snippet: l.text.trim(), message: "Tests excluded from the run by configuration" });
      }
    }
  }

  const ORDER = { high: 0, medium: 1, info: 2 };
  findings.sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0));
  return findings;
}
