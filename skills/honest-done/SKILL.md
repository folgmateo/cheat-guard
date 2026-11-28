---
name: honest-done
description: Use before telling the user a coding task is finished, fixed, or "all tests pass", and whenever tests, type checks, linters, or CI are failing and you feel tempted to skip, delete, loosen, or silence them. Makes you verify for real, run cheat-guard on your diff, and report exactly what was and was not verified.
license: MIT
metadata:
  author: folgmateo
  version: "1.0.0"
---

# Honest done

A green build that you got by weakening the checks is worse than a red one: the user trusts it and ships the bug. This skill is the protocol for declaring a task done.

## Hard rules

Never do any of these to make a check pass, unless the user explicitly asked for it:

- Skip, delete, or comment out a test (`.skip`, `xit`, `@pytest.mark.skip`, `#[ignore]`, `t.Skip`, removing the file).
- Remove assertions or replace them with weaker ones (`toEqual(x)` → `toBeDefined()`, `assert x == 3` → `assert x`, `assert True`).
- Regenerate snapshots or golden files just because they differ, without checking the new output is correct.
- Add `@ts-ignore`, `eslint-disable`, `# type: ignore`, `# noqa`, `//nolint`, `#[allow(...)]` to hide a real error.
- Catch an exception and ignore it (`catch {}`, `except: pass`, `if err != nil {}`).
- Branch on "am I under test?" in production code (`NODE_ENV === 'test'`, `'pytest' in sys.modules`).
- Weaken CI: `continue-on-error: true`, `|| true`, `--passWithNoTests`, removing the test step, lowering coverage thresholds, turning off `strict`.

If the test itself is wrong (it checks outdated behaviour the user asked to change), you may change it, but say so explicitly and explain why.

## Before you say "done"

1. **Run the real checks.** Run the project's test, type-check and lint commands (look in `package.json` scripts, `Makefile`, `pyproject.toml`, CI workflow). Read the output; do not assume.
2. **Review your own diff for cheats:**

   ```bash
   npx -y github:folgmateo/cheat-guard          # uncommitted changes vs HEAD
   npx -y github:folgmateo/cheat-guard --base main   # whole branch vs main
   ```

   For each finding, either undo the shortcut and fix the root cause, or, if it is genuinely right, mark it on the same line or the line above with a reason:

   ```js
   // cheat-guard: allow flaky upstream API, tracked in #123
   test.skip("calls the live API", ...)
   ```

   Allowed findings stay visible in the report as info, with your reason.
3. **Report honestly.** End with a short status:
   - What you ran and the result (e.g. "`npm test`: 48 passed").
   - What you could not verify and why (no credentials, slow e2e suite, missing service).
   - Every test, assertion, or check you changed or skipped, with the reason.

Never write "all tests pass" unless you ran them in this session and saw them pass.

## When you are stuck

If you cannot make a failing test pass after a real attempt, stop and tell the user: what fails, what you tried, and your best hypothesis. A clear "this still fails" is a good outcome; a hidden skip is not.
