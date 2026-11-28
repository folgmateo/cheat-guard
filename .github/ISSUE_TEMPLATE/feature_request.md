---
name: Feature request
about: Suggest a new cheat pattern, a language, an output format or a CLI option
title: "feat: "
labels: enhancement
---

**The agent mistake this would catch**
Describe the cheat or problem in concrete terms, ideally with a real example of an agent (or a human) doing it. Example: "the agent replaces `expect(x).toEqual(3)` with `expect(x).toBeTruthy()`".

**Proposed behaviour**
What cheat-guard should report, at what severity (`high`, `medium`, `info`), and on which files or languages.

**Example diff**
```diff
# the change cheat-guard should flag (and a similar change it should NOT flag)
```

**Why it fits cheat-guard**
cheat-guard is zero-dependency and pattern-based. Say how this stays small and what the false-positive risk is.

**Alternatives you considered**
Including `cheat-guard: allow` or doing it in your own CI step.
