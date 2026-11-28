---
name: Bug report
about: cheat-guard missed a cheat, flagged something it shouldn't, or crashed
title: "bug: "
labels: bug
---

**What happened**
A clear description. Is it a false positive (flagged a legitimate change), a false negative (missed a cheat), a crash, or a wrong exit code?

**Command you ran**
```bash
npx -y github:folgmateo/cheat-guard --base main
```

**Output you got**
```text
paste the output here
```

**Expected**
What you expected cheat-guard to report (or not report).

**Minimal diff or repro**
The smallest diff that shows the problem. A `git diff` snippet or a `--diff file.patch` is ideal. Remove anything private.

**Environment**
- cheat-guard version (`npx -y github:folgmateo/cheat-guard --version`):
- Node.js version (`node --version`):
- OS:
