# Contributing to cheat-guard

Thanks for helping! cheat-guard is a small, zero-dependency tool, and most contributions are a new pattern, a rule fix, or a clearer message.

## Setup

Requires Node.js 22 or newer. There is nothing to install.

```bash
git clone https://github.com/folgmateo/cheat-guard.git
cd cheat-guard
npm test
```

## Where things live

| Path | What it does |
| --- | --- |
| `src/patterns.js` | Regexes and path lists (the "vocabulary" of cheats). Add new patterns here. |
| `src/rules.js` | Applies the patterns to parsed diff files and produces findings. |
| `src/diff.js` | Minimal unified-diff parser (`parseDiff`). |
| `src/index.js` | `getDiff` (runs git) and `review` (library entry point). |
| `bin/cheat-guard.js` | The CLI: flags, exit codes, human/JSON/Markdown output. |
| `test/` | `node:test` suite. `helpers.js` builds throwaway git repos. |
| `skills/honest-done/` | The Agent Skill that tells agents not to cheat. |
| `action.yml` | The composite GitHub Action. |

## Adding a rule

1. Add the regex to `src/patterns.js` (or extend an existing list). Keep each regex narrow: a false positive costs a reviewer's attention.
2. Use it in `src/rules.js` with the right severity: `high` blocks CI, `medium` needs a look, `info` is only reported.
3. Add a test in `test/cheat-guard.test.js` that shows the rule firing **and** a similar clean change that must not fire.
4. Add a row to the rule table in `README.md`.

## Adding a test

Use `makeRepo(before, after)` from `test/helpers.js` to build a real git repo and `reviewRepo` / `review` to check findings. Prefer assertions on rule IDs and severities over exact message text.

## Before you open a PR

- `npm test` passes on Node 22 (CI also runs 24 and 26).
- New behaviour has a test; bug fixes have a regression test that fails without the fix.
- No new dependencies. The package deliberately has none.
- Please don't commit fake cheats (`.skip`, `|| true`, etc.) in test fixtures outside `test/`. CI runs cheat-guard on its own changes and excludes `test/` and `src/patterns.js` for that reason.
- If a finding is intentional in your change, use `cheat-guard: allow <reason>` on that line, as the README describes.

## Reporting bugs and ideas

Use the issue templates: a bug report includes the diff (or a minimal repro) and the output you got. Feature requests should say which real agent mistake they would catch. See [ROADMAP.md](ROADMAP.md) for good first issues.

---

## Español

¡Gracias por ayudar! cheat-guard es una herramienta pequeña y sin dependencias. La mayoría de las contribuciones son un patrón nuevo, una corrección de regla o un mensaje más claro.

### Puesta en marcha

Requiere Node.js 22 o superior. No hay nada que instalar.

```bash
git clone https://github.com/folgmateo/cheat-guard.git
cd cheat-guard
npm test
```

### Dónde está cada cosa

- `src/patterns.js`: expresiones regulares y listas de rutas. Los patrones nuevos van aquí.
- `src/rules.js`: aplica los patrones a los archivos del diff y genera los hallazgos.
- `src/diff.js`: parser mínimo de diffs unificados.
- `src/index.js`: `getDiff` (ejecuta git) y `review` (entrada de la librería).
- `bin/cheat-guard.js`: la CLI (flags, códigos de salida, salida humana/JSON/Markdown).
- `test/`: suite con `node:test`. `helpers.js` crea repos git temporales.

### Agregar una regla

1. Agregá la regex en `src/patterns.js`. Mantenela específica: un falso positivo le cuesta atención a quien revisa.
2. Usala en `src/rules.js` con la severidad correcta: `high` bloquea el CI, `medium` requiere revisión, `info` solo informa.
3. Agregá un test en `test/cheat-guard.test.js` que muestre que la regla se dispara **y** un cambio parecido que no debe dispararla.
4. Agregá una fila a la tabla de reglas del `README.md`.

### Antes de abrir un PR

- `npm test` pasa en Node 22 (el CI también corre 24 y 26).
- Lo nuevo tiene test; las correcciones de bugs tienen un test de regresión que falla sin la corrección.
- No agregues dependencias.
- No commitees trampas de ejemplo (`.skip`, `|| true`, etc.) fuera de `test/`: el CI corre cheat-guard sobre sus propios cambios.
- Si un hallazgo es intencional, usá `cheat-guard: allow <razón>` en esa línea, como explica el README.

### Reportar bugs e ideas

Usá las plantillas de issues. Ver [ROADMAP.md](ROADMAP.md) para ideas de primera contribución.
