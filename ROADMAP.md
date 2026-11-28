# Roadmap

cheat-guard is small on purpose. The roadmap is a short list of concrete work, not a promise of dates.

## Good first issues

### 1. Unquote C-style file names in the diff parser

**Why:** git quotes paths that contain tabs, double quotes, backslashes or other control characters (for example `diff --git "a/with\ttab.test.js" "b/with\ttab.test.js"`). `parseDiff` keeps the quotes, so the path-based rules (`tests/`, CI and config paths) never match those files and they get silently skipped. Non-ASCII names are already fixed by `core.quotePath=false`.

**Where:** `src/diff.js` (`parseDiff`: the `diff --git` regex and the `---`/`+++` handlers). Add a small helper that turns `"..."` with C escapes (`\t`, `\"`, `\\`, octal `\303`) into the real path, and use it for all three places. Test it with `parseDiff` on a hand-written patch, no git needed.

### 2. Cover `skipif` and `skipIf` in the skip rules

**Why:** `@unittest.skipIf(...)` and `@pytest.mark.skipif(...)` disable tests exactly like `@unittest.skip` and `@pytest.mark.skip`, but the current patterns miss them. The `\b` after `skip` in `@unittest\.(?:skip|expectedFailure)\b` rejects `skipIf`, and the pytest pattern only lists `skip` and `xfail`.

**Where:** `src/patterns.js` (`SKIP`). Add the two forms, then add a positive case and a negative case (a `skipif` in production code, or a test that is not skipped) to `test/cheat-guard.test.js`. The rule ID is `tests/skip-added`.

### 3. Explain an empty review

**Why:** when nothing is found to review (wrong directory, nothing staged, everything excluded), the CLI prints `✔ 0 file(s) reviewed` and exits 0. That looks like a pass, but nothing was checked. A short hint (for example "no changes found; use --base <ref> to review a branch") would stop people from trusting an empty result.

**Where:** `bin/cheat-guard.js`, the final summary line and the `--markdown` branch. Use `r.filesChanged === 0` to decide. Keep the exit code at 0 unless the user asks for a strict mode. Add a CLI test in `test/cheat-guard.test.js` next to the existing `CLI:` tests.

## Next ideas

- **SARIF output** (`--sarif`) so findings appear in GitHub code scanning, not only as annotations and job summaries.
- **Allow-comment expiry**: `cheat-guard: allow <reason> until 2027-01-01`, which turns the allow back into a finding after the date.
- **Repo config file** (`.cheat-guard.json`) for excludes and per-rule severity, instead of repeating flags in every workflow.
- **Pre-commit framework hook** (`.pre-commit-hooks.yaml`) alongside the current `--staged` example.
- **More languages for the test rules**: Go table-driven tests with `t.Skip` in loops, and Kotlin/Swift `XCTSkip` variants.
- **Open question:** allow comments on *removed* lines are matched by line number, so an escape hatch can sometimes attach to the wrong finding. A hunk-aware match would fix it, but it needs the parser to track hunks. Discuss in an issue before changing it.
