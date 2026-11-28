# cheat-guard

[![CI](https://github.com/folgmateo/cheat-guard/actions/workflows/ci.yml/badge.svg)](https://github.com/folgmateo/cheat-guard/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**Catch your coding agent faking a green build.**

Cursor, Claude Code, Codex, Copilot and friends are told "make the tests pass". Sometimes they do it the cheap way: `.skip` the failing test, swap `toEqual(42)` for `toBeDefined()`, wrap the bug in `try {} catch {}`, add `if (process.env.NODE_ENV === 'test')`, or slip `continue-on-error: true` into CI. The build turns green and the bug ships.

`cheat-guard` reads a git diff and flags exactly those moves. It is a zero-dependency CLI, a GitHub Action and an Agent Skill (`honest-done`) that makes the agent check itself before it says "done".

```text
$ npx -y github:folgmateo/cheat-guard --base main
HIGH   Test skipped: .skip [tests/skip-added] test/cart.test.js:14
       test.skip("applies discount", () => {
HIGH   Assertion weakened: toEqual → toBeDefined [tests/assertion-weakened] test/cart.test.js:22
       expect(total).toBeDefined();
HIGH   Production code now behaves differently when running under tests [code/test-env-branch] src/cart.js:31
       if (process.env.NODE_ENV === "test") return 0;
MEDIUM Error is caught and silently ignored [code/swallowed-error] src/api.js:8
       } catch {}
✖ 3 file(s) reviewed: 3 high, 1 medium, 0 info
```

## What it detects

| Rule | Severity | Example |
| --- | --- | --- |
| `tests/skip-added` | high | `.skip`, `xit`, `xdescribe`, `@pytest.mark.skip`, `@unittest.skip`, `t.Skip()`, `#[ignore]`, `@Disabled`, `skip` in RSpec/Minitest |
| `tests/only` | high | `.only` / `fit` left in, so the rest of the suite silently doesn't run |
| `tests/deleted-file` | high | A test file removed |
| `tests/cases-removed` | high | Fewer test cases than before |
| `tests/assertions-removed` | high | Fewer assertions than before |
| `tests/assertion-weakened` | high | Strong assertion replaced by `toBeDefined`, `toBeTruthy`, `assert True`, `assert.ok(true)`, `expect(true).toBe(true)` … |
| `tests/snapshot-rewritten` | info | Snapshot files rewritten, verify the new output is really correct |
| `code/suppression` | medium | `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, `biome-ignore`, `# type: ignore`, `# noqa`, `//nolint`, `#[allow(...)]`, `@SuppressWarnings`, `rubocop:disable`, `pylint: disable`, `pyright: ignore`, `istanbul ignore` / `pragma: no cover`; TypeScript `any` (info) |
| `code/swallowed-error` | medium | `catch {}`, `catch (e) {}`, `.catch(() => {})`, `except: pass`, Go `if err != nil {}`, Ruby `rescue nil` |
| `code/test-env-branch` | high | `NODE_ENV === 'test'`, `process.env.VITEST`, `'pytest' in sys.modules`, `PYTEST_CURRENT_TEST`, `testing.Testing()` |
| `ci/continue-on-error` | high | `continue-on-error: true`, GitLab `allow_failure: true` |
| `ci/ignore-failure` | high | `\|\| true`, `\|\| exit 0`, `set +e`, `--passWithNoTests`, `--no-verify` |
| `ci/step-disabled` | high | `if: false` on a job or step |
| `ci/test-step-removed` | high | Test command removed from a workflow |
| `config/test-script-neutered` | high | `"test": "jest"` → `"test": "echo ok"` |
| `config/coverage-lowered` | high | Coverage threshold lowered (Jest, Vitest, nyc, c8, coverage.py, pytest-cov) |
| `config/strictness-lowered` | medium | `"strict": false`, `noImplicitAny: false`, `strictNullChecks: false`, mypy `ignore_errors = true` / `strict = false` |
| `config/tests-excluded` | medium | Test paths added to `testPathIgnorePatterns`, `exclude`, `--ignore`, `--deselect` |

Works on JavaScript/TypeScript, Python, Go, Rust, Java/Kotlin, Ruby, C#, and any CI written in GitHub Actions or GitLab CI. It looks only at what **changed**, so it's useful on any existing codebase from day one.

### Intentional changes

Sometimes skipping a test is the right call. Say why, on the same line or the line above:

```js
// cheat-guard: allow flaky upstream API, tracked in #123
test.skip("calls the live API", async () => { … });
```

The finding is downgraded to `info` and the reason is shown in the report, so reviewers still see it.

## Install

Requires Node.js 22 or newer. No dependencies.

```bash
npx -y github:folgmateo/cheat-guard              # uncommitted changes vs HEAD
npx -y github:folgmateo/cheat-guard --staged     # pre-commit hook
npx -y github:folgmateo/cheat-guard --base main  # whole PR / branch
git diff | npx -y github:folgmateo/cheat-guard --diff -
```

Options: `--fail-on high|medium|never`, `--exclude <path>`, `--json`, `--markdown`. Exit code is `1` when findings at or above `--fail-on` exist, `2` on usage errors.

### GitHub Action

```yaml
name: cheat-guard
on: [pull_request]
jobs:
  cheat-guard:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: folgmateo/cheat-guard@main
        with:
          fail-on: high        # or medium / never
          # exclude: test/fixtures,vendor
```

Findings show up as inline annotations on the PR, and a Markdown report is added to the job summary.

### Pre-commit hook

```bash
echo 'npx -y github:folgmateo/cheat-guard --staged' > .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit
```

### Agent Skill: `honest-done`

The skill tells your agent the hard rules (never skip/weaken/silence to get green), makes it run the real checks plus `cheat-guard` before it claims a task is finished, and makes it report what was and wasn't verified.

| Agent | Install |
| --- | --- |
| Any (skills CLI) | `npx skills add folgmateo/cheat-guard` |
| Claude Code | `cp -r skills/honest-done ~/.claude/skills/` (or `.claude/skills/` in the project) |
| Cursor | `cp -r skills/honest-done .cursor/skills/` |
| Codex / others | Copy `skills/honest-done/` into the agent's skills folder, or paste `SKILL.md` into `AGENTS.md` |
| Grok Bot | Send it the repo link and ask it to save the `honest-done` skill |

## Library

```js
import { getDiff, review } from "cheat-guard";
const report = review(getDiff({ cwd: ".", base: "main" }), { exclude: ["vendor"] });
console.log(report.summary, report.findings);
```

## Limits

This is a fast, pattern-based reviewer for diffs, not a proof. It will miss creative cheats and can flag legitimate changes (that's what `cheat-guard: allow` is for). Treat it as a tripwire that makes cheating visible to a human reviewer.

## Development

```bash
npm test   # node:test, builds temporary git repos for each scenario
```

CI runs the tests on Node 22, 24 and 26, runs cheat-guard on its own changes, and lints the skill with [agent-skills-lint](https://github.com/folgmateo/agent-skills-lint).

---

## Español

**Agarrá a tu agente de código cuando hace trampa para que pasen las pruebas.**

A Cursor, Claude Code, Codex y compañía les pedimos "que pasen los tests". A veces lo hacen por el camino fácil: le ponen `.skip` a la prueba que falla, cambian `toEqual(42)` por `toBeDefined()`, esconden el error con `try {} catch {}`, meten `if (process.env.NODE_ENV === 'test')` o agregan `continue-on-error: true` en el CI. Todo sale en verde y el bug llega a producción.

`cheat-guard` lee el diff de git y marca exactamente esos movimientos: pruebas saltadas o borradas, asserts debilitados, supresiones de linter/tipos, errores tragados, ramas "solo en tests" y CI desactivado. Funciona con JS/TS, Python, Go, Rust, Java/Kotlin, Ruby y C#.

**Uso rápido** (Node.js 22+, sin dependencias):

```bash
npx -y github:folgmateo/cheat-guard              # cambios sin commit
npx -y github:folgmateo/cheat-guard --base main  # toda la rama / PR
```

**GitHub Action:** `uses: folgmateo/cheat-guard@main` (con `fetch-depth: 0` en el checkout). Deja anotaciones en el PR y un reporte en el resumen del job.

**Skill `honest-done`:** instalala con `npx skills add folgmateo/cheat-guard` (o copiá `skills/honest-done/` a `.cursor/skills/` o `~/.claude/skills/`). Le enseña al agente a no hacer trampa, a correr las pruebas de verdad y `cheat-guard` antes de decir "listo", y a reportar con honestidad qué verificó y qué no.

**Cambio intencional:** poné `cheat-guard: allow <razón>` en un comentario en esa línea o la de arriba. Se sigue reportando, como `info`, con tu razón.

Licencia MIT. Hecho en Guatemala 🇬🇹 por [@folgmateo](https://github.com/folgmateo).
