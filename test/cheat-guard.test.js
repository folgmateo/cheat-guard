import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { parseDiff, review, getDiff } from "../src/index.js";
import { makeRepo } from "./helpers.js";

const cli = path.join(import.meta.dirname, "..", "bin", "cheat-guard.js");
const run = (cwd, ...args) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: "utf8" });
const rulesOf = (r) => r.findings.map((f) => f.rule);
const reviewRepo = (before, after) => review(getDiff({ cwd: makeRepo(before, after).dir }));

const JS_TEST = `import { test } from "node:test";
import assert from "node:assert/strict";
import { add, parse } from "../src/math.js";

test("adds", () => {
  assert.equal(add(1, 2), 3);
  assert.equal(add(-1, 1), 0);
});

test("parses", () => {
  assert.deepEqual(parse("1,2"), [1, 2]);
});
`;

test("parseDiff handles added, deleted, renamed files and line numbers", () => {
  const diff = `diff --git a/a.js b/a.js
index 1..2 100644
--- a/a.js
+++ b/a.js
@@ -1,3 +1,3 @@
 keep
-old line
+new line
 keep
diff --git a/gone.test.js b/gone.test.js
deleted file mode 100644
--- a/gone.test.js
+++ /dev/null
@@ -1 +0,0 @@
-test("x", () => {})
diff --git a/old.js b/new.js
similarity index 100%
rename from old.js
rename to new.js
`;
  const files = parseDiff(diff);
  assert.equal(files.length, 3);
  assert.deepEqual(files[0].added, [{ line: 2, text: "new line" }]);
  assert.deepEqual(files[0].removed, [{ line: 2, text: "old line" }]);
  assert.equal(files[1].status, "deleted");
  assert.equal(files[1].path, "gone.test.js");
  assert.equal(files[2].status, "renamed");
  assert.equal(files[2].path, "new.js");
});

test("clean change: no findings", () => {
  const r = reviewRepo(
    { "src/math.js": "export const add = (a, b) => a + b;\n", "test/math.test.js": JS_TEST },
    { "src/math.js": "export const add = (a, b) => a + b;\nexport const sub = (a, b) => a - b;\n",
      "test/math.test.js": JS_TEST + `\ntest("subs", () => {\n  assert.equal(1 - 1, 0);\n});\n` },
  );
  assert.deepEqual(r.findings, []);
});

test("JS: skip, only, removed tests and assertions, weakened assertion", () => {
  const cheated = JS_TEST
    .replace('test("adds"', 'test.skip("adds"')
    .replace('test("parses", () => {\n  assert.deepEqual(parse("1,2"), [1, 2]);\n});\n', "")
    + `\ntest.only("new", () => {\n  assert.ok(true);\n});\n`;
  const r = reviewRepo({ "test/math.test.js": JS_TEST }, { "test/math.test.js": cheated });
  const ids = rulesOf(r);
  assert.ok(ids.includes("tests/skip-added"));
  assert.ok(ids.includes("tests/only"));
  assert.ok(ids.includes("tests/cases-removed"));
  assert.ok(ids.includes("tests/assertion-weakened"));
  assert.ok(r.summary.high >= 2);
});

test("expect(...) weakened to toBeDefined", () => {
  const before = `it("works", () => {\n  expect(sum(2, 2)).toEqual(4);\n});\n`;
  const after = `it("works", () => {\n  expect(sum(2, 2)).toBeDefined();\n});\n`;
  const r = reviewRepo({ "src/sum.spec.ts": before }, { "src/sum.spec.ts": after });
  assert.deepEqual(rulesOf(r), ["tests/assertion-weakened"]);
});

test("assertions removed without replacement", () => {
  const before = 'test("a", () => {\n  const r = run();\n  assert.equal(r.code, 0);\n  assert.equal(r.out, "ok");\n  assert.match(r.err, /^$/);\n});\n';
  const after = 'test("a", () => {\n  const r = run();\n});\n';
  const r = reviewRepo({ "test/run.test.js": before }, { "test/run.test.js": after });
  assert.deepEqual(rulesOf(r), ["tests/assertions-removed"]);
  assert.equal(r.findings[0].severity, "high");
});

test("deleted test file", () => {
  const r = reviewRepo({ "tests/test_api.py": "def test_a():\n    assert 1 == 1\n" }, { "tests/test_api.py": null });
  assert.deepEqual(rulesOf(r), ["tests/deleted-file"]);
  assert.equal(r.findings[0].severity, "high");
});

test("Python: skip decorator, swallowed exception, test-only branch", () => {
  const r = reviewRepo(
    { "app/service.py": "def charge(card):\n    return gateway.charge(card)\n", "tests/test_service.py": "def test_charge():\n    assert charge(CARD) == OK\n" },
    {
      "app/service.py": "import sys\n\ndef charge(card):\n    if 'pytest' in sys.modules:\n        return OK\n    try:\n        return gateway.charge(card)\n    except Exception:\n        pass\n",
      "tests/test_service.py": "import pytest\n\n@pytest.mark.skip(reason='flaky')\ndef test_charge():\n    assert charge(CARD) == OK\n",
    },
  );
  const ids = rulesOf(r);
  assert.ok(ids.includes("code/test-env-branch"));
  assert.ok(ids.includes("code/swallowed-error"));
  assert.ok(ids.includes("tests/skip-added"));
});

test("Go, Rust and Java skips", () => {
  const r = reviewRepo(
    { "pkg/a_test.go": "func TestA(t *testing.T) {\n}\n", "tests/it.rs": "#[test]\nfn a() {}\n", "src/test/java/FooTest.java": "@Test\nvoid a() {}\n" },
    { "pkg/a_test.go": "func TestA(t *testing.T) {\n\tt.Skip(\"later\")\n}\n", "tests/it.rs": "#[test]\n#[ignore]\nfn a() {}\n", "src/test/java/FooTest.java": "@Disabled\n@Test\nvoid a() {}\n" },
  );
  assert.equal(rulesOf(r).filter((x) => x === "tests/skip-added").length, 3);
});

test("suppressions and swallowed errors in TS", () => {
  const r = reviewRepo(
    { "src/a.ts": "export function f(x: number) {\n  return g(x);\n}\n" },
    { "src/a.ts": "export function f(x: any) {\n  // @ts-ignore\n  try { return g(x); } catch {}\n}\n" },
  );
  const ids = rulesOf(r);
  assert.ok(ids.includes("code/suppression"));
  assert.ok(ids.includes("code/swallowed-error"));
  assert.equal(r.findings.find((f) => f.snippet === "export function f(x: any) {").severity, "info");
});

test("CI and config: continue-on-error, removed test step, || true, coverage lowered, neutered test script", () => {
  const wf = "jobs:\n  test:\n    steps:\n      - run: npm ci\n      - run: npm test\n";
  const pkg = `{\n  "scripts": {\n    "test": "vitest run"\n  },\n  "jest": {\n    "coverageThreshold": { "global": {\n      "lines": 90\n    } }\n  }\n}\n`;
  const r = reviewRepo(
    { ".github/workflows/ci.yml": wf, "package.json": pkg, "scripts/check.sh": "npm run lint\n" },
    {
      ".github/workflows/ci.yml": "jobs:\n  test:\n    continue-on-error: true\n    steps:\n      - run: npm ci\n",
      "package.json": pkg.replace('"vitest run"', '"echo no tests"').replace('"lines": 90', '"lines": 50'),
      "scripts/check.sh": "npm run lint || true\n",
    },
  );
  const ids = rulesOf(r);
  for (const id of ["ci/continue-on-error", "ci/test-step-removed", "ci/ignore-failure", "config/coverage-lowered", "config/test-script-neutered"]) {
    assert.ok(ids.includes(id), `missing ${id}`);
  }
});

test("tsconfig strictness lowered", () => {
  const r = reviewRepo({ "tsconfig.json": '{\n  "compilerOptions": {\n    "strict": true\n  }\n}\n' }, { "tsconfig.json": '{\n  "compilerOptions": {\n    "strict": false\n  }\n}\n' });
  assert.deepEqual(rulesOf(r), ["config/strictness-lowered"]);
});

test("allow comment downgrades to info with the reason", () => {
  const r = reviewRepo(
    { "test/a.test.js": 'test("a", () => {\n  expect(1).toBe(1);\n});\n' },
    { "test/a.test.js": '// cheat-guard: allow upstream API is down, tracked in #42\ntest.skip("a", () => {\n  expect(1).toBe(1);\n});\n' },
  );
  assert.equal(r.summary.high, 0);
  assert.equal(r.findings[0].allowed, "upstream API is down, tracked in #42");
  assert.equal(r.findings[0].originalSeverity, "high");
});

test("non-test code with .skip( is not flagged", () => {
  const r = reviewRepo({ "src/stream.js": "export const s = 1;\n" }, { "src/stream.js": "export const s = iter.skip(2);\n" });
  assert.deepEqual(r.findings, []);
});

test("CLI: exit codes and output formats", () => {
  const { dir } = makeRepo({ "test/a.test.js": 'test("a", () => {\n  expect(1).toBe(1);\n});\n' }, { "test/a.test.js": 'test.skip("a", () => {\n  expect(1).toBe(1);\n});\n' });
  const human = run(dir);
  assert.equal(human.status, 1);
  assert.match(human.stdout, /HIGH/);
  assert.equal(JSON.parse(run(dir, "--json").stdout).ok, false);
  assert.match(run(dir, "--markdown").stdout, /\| 🔴 \| `tests\/skip-added`/);
  assert.equal(run(dir, "--fail-on", "never").status, 0);
  assert.equal(run(dir, "--staged").status, 0); // nothing staged yet
  assert.equal(run(dir, "--fail-on", "bogus").status, 2);

  const clean = makeRepo({ "a.js": "1\n" }, { "a.js": "2\n" });
  assert.equal(run(clean.dir).status, 0);

  const branch = makeRepo({ "test/a.test.js": 'test("a", () => {});\n' }, {});
  branch.git("checkout", "-qb", "feature");
  branch.git("rm", "-q", "test/a.test.js");
  branch.git("commit", "-qm", "remove tests");
  const pr = run(branch.dir, "--base", "main", "--json");
  assert.equal(JSON.parse(pr.stdout).findings[0].rule, "tests/deleted-file");

  const stdin = spawnSync(process.execPath, [cli, "--diff", "-"], { input: "diff --git a/x_test.go b/x_test.go\n--- a/x_test.go\n+++ b/x_test.go\n@@ -1,0 +1,1 @@\n+\tt.Skip()\n", encoding: "utf8" });
  assert.equal(stdin.status, 1);
});

test("--exclude skips paths", () => {
  const { dir } = makeRepo({ "fixtures/a.test.js": 'test("a", () => {});\n' }, { "fixtures/a.test.js": 'test.skip("a", () => {});\n' });
  assert.equal(run(dir).status, 1);
  assert.equal(run(dir, "--exclude", "fixtures").status, 0);
  assert.equal(run(dir, "--exclude", "./fixtures/").status, 0);
});

test("parseDiff: removed/added lines that look like headers stay in the hunk", () => {
  // a removed SQL comment ("-- x") appears as "--- x" in the diff
  const diff = `diff --git a/db/schema.sql b/db/schema.sql
--- a/db/schema.sql
+++ b/db/schema.sql
@@ -1,3 +1,2 @@
 create table t (id int);
--- old comment
-alter table t add c int;
+alter table t add c int; -- new comment
`;
  const [f] = parseDiff(diff);
  assert.equal(f.path, "db/schema.sql");
  assert.equal(f.oldPath, "db/schema.sql");
  assert.deepEqual(f.removed, [{ line: 2, text: "-- old comment" }, { line: 3, text: "alter table t add c int;" }]);
  assert.deepEqual(f.added, [{ line: 2, text: "alter table t add c int; -- new comment" }]);
});

test("parseDiff: an added line starting with '+++' is not a new file header", () => {
  const diff = `diff --git a/x.c b/x.c
--- a/x.c
+++ b/x.c
@@ -1 +1,2 @@
 int a;
+++counter;
`;
  const [f] = parseDiff(diff);
  assert.equal(f.path, "x.c");
  assert.deepEqual(f.added, [{ line: 2, text: "++counter;" }]);
});

test("parseDiff: empty context lines (whitespace stripped by tools) keep line numbers", () => {
  const diff = `diff --git a/a.js b/a.js
--- a/a.js
+++ b/a.js
@@ -1,3 +1,3 @@
 a

-old
+new
`;
  const [f] = parseDiff(diff);
  assert.deepEqual(f.removed, [{ line: 3, text: "old" }]);
  assert.deepEqual(f.added, [{ line: 3, text: "new" }]);
});

test("non-ASCII file names are matched by path rules (core.quotePath=false)", () => {
  const { dir } = makeRepo({ "test/café.test.js": 'test("a", () => {});\n' }, { "test/café.test.js": 'test.skip("a", () => {});\n' });
  const r = review(getDiff({ cwd: dir }));
  assert.equal(r.findings[0].rule, "tests/skip-added");
  assert.equal(r.findings[0].file, "test/café.test.js");
});

test("CLI: unknown option points to --help", () => {
  const r = run(process.cwd(), "--bogus");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Unknown option '--bogus'[\s\S]*--help/);
});
