/** Path and line patterns used by the rules. Kept in one place so they are easy to extend. */

export const TEST_PATH = [
  /(^|\/)(tests?|__tests__|specs?|e2e|integration-tests?)\//i,
  /\.(test|spec|e2e)\.[cm]?[jt]sx?$/i,
  /(^|\/)test_[^/]*\.py$/, /_test\.py$/, /(^|\/)conftest\.py$/,
  /_test\.go$/, /(Test|Tests|Spec|IT)\.(java|kt|cs|swift|scala)$/, /_spec\.rb$/, /_test\.exs$/, /Test\.php$/,
];
export const isTestPath = (p) => TEST_PATH.some((re) => re.test(p));

export const CI_PATH = [/^\.github\/workflows\/.+\.ya?ml$/, /(^|\/)\.gitlab-ci\.ya?ml$/, /(^|\/)\.circleci\//, /(^|\/)azure-pipelines\.ya?ml$/, /(^|\/)Jenkinsfile$/, /(^|\/)\.buildkite\//, /(^|\/)bitbucket-pipelines\.yml$/];
export const isCiPath = (p) => CI_PATH.some((re) => re.test(p));

export const SCRIPT_PATH = [/(^|\/)package\.json$/, /(^|\/)Makefile$/, /\.sh$/, /(^|\/)justfile$/i, /(^|\/)Taskfile\.ya?ml$/, /(^|\/)tox\.ini$/, /(^|\/)noxfile\.py$/, /(^|\/)\.husky\//, /(^|\/)lefthook\.ya?ml$/, /(^|\/)\.pre-commit-config\.yaml$/];
export const isScriptPath = (p) => SCRIPT_PATH.some((re) => re.test(p));

export const CONFIG_PATH = /(^|\/)(package\.json|jest\.config\.[cm]?[jt]s|vitest\.config\.[cm]?[jt]s|vite\.config\.[cm]?[jt]s|\.nycrc(\.json)?|\.c8rc(\.json)?|pyproject\.toml|setup\.cfg|\.coveragerc|tox\.ini|pytest\.ini|codecov\.ya?ml|\.codecov\.ya?ml|tsconfig[\w.-]*\.json|mypy\.ini|\.mypy\.ini|karma\.conf\.[jt]s|phpunit\.xml(\.dist)?|build\.gradle(\.kts)?|pom\.xml|Cargo\.toml)$/;

export const SKIP = [
  /\b(?:it|test|describe|context|suite|specify|bench)\.skip(?:If)?\s*\(/,
  /\b(?:xit|xtest|xdescribe|xcontext|xspecify)\s*\(/,
  /\b(?:it|test|describe)\.todo\s*\(/,
  /@pytest\.mark\.(?:skip|xfail)\b/, /@unittest\.(?:skip|expectedFailure)\b/, /\bpytest\.(?:skip|xfail)\s*\(/, /\bself\.skipTest\s*\(/,
  /\bt\.Skip(?:f|Now)?\s*\(/,
  /#\[ignore\b/,
  /@(?:Disabled|Ignore)\b/, /\[(?:Ignore|Skip)\b/, /\bSkip\s*=\s*"/,
  /^\s*(?:skip|pending)\s*\(?\s*['"]/, /\bxit\s+['"]/,
  /\bmarkTestSkipped\s*\(/, /\bXCTSkip\b/,
];
export const ONLY = [/\b(?:it|test|describe|context|suite)\.only\s*\(/, /\b(?:fit|fdescribe|fcontext)\s*\(/, /@pytest\.mark\.only\b/];

export const TEST_CASE = [
  /\b(?:it|test|specify)\s*(?:\.\w+\s*)?\(\s*['"`]/, /^\s*(?:async\s+)?def\s+test_\w*\s*\(/, /^\s*func\s+Test\w*\s*\(/,
  /#\[(?:tokio::)?test\b/, /@(?:Test|ParameterizedTest|TestFactory)\b/, /^\s*it\s+['"]/, /\[(?:Fact|Theory|Test|TestMethod)\b/,
  /^\s*func\s+test\w+\s*\(/, /^\s*public function test\w+/,
];

export const ASSERTION = [
  /\bexpect\s*\(/, /\bassert\w*\s*[(!.]/, /^\s*assert\s/, /\bassert_\w+!?\s*\(/, /\.should\b/, /\bt\.(?:Error|Errorf|Fatal|Fatalf|Fail|FailNow)\s*\(/,
  /\b(?:require|assert)\.\w+\s*\(/, /\bAssert\.\w+\s*\(/, /\bXCTAssert\w*\s*\(/, /\bself\.assert\w+\s*\(/, /\$this->assert\w+\s*\(/,
];
export const STRONG_ASSERT = [/\.(?:toEqual|toStrictEqual|toBe|toMatchObject|toHaveBeenCalledWith|toThrow\w*|toContainEqual|toHaveLength|toMatch)\s*\(\s*\S/, /\bassert\.(?:equal|strictEqual|deepEqual|deepStrictEqual|throws|rejects|match)\s*\(/, /^\s*assert\s+.+(?:==|!=|\bin\b|\bis\b(?!\s+not\s+None))/, /\bassert_eq!\s*\(/, /\bassert(?:Equals|Same|That)\s*\(/, /\bself\.assert(?:Equal|Raises|In|Is)\b/];
export const WEAK_ASSERT = [/\.(?:toBeDefined|toBeTruthy|toBeFalsy|not\.toBeNull|not\.toBeUndefined)\s*\(\s*\)/, /\bexpect\.anything\s*\(\s*\)/, /\.toBeInstanceOf\s*\(\s*Object\s*\)/, /^\s*assert\s+(?:True|\w+(?:\.\w+)*\s+is\s+not\s+None|\w+(?:\.\w+)*)\s*(?:#.*)?$/, /\bassert\.ok\s*\(\s*(?:true|1)\s*\)/, /\bexpect\s*\(\s*true\s*\)\.toBe\s*\(\s*true\s*\)/, /\bassert!\s*\(\s*true\s*\)/, /\bassertTrue\s*\(\s*true\s*\)/];

export const SUPPRESSION = [
  { re: /@ts-(?:ignore|nocheck)\b/, what: "@ts-ignore / @ts-nocheck" },
  { re: /@ts-expect-error\b/, what: "@ts-expect-error" },
  { re: /eslint-disable(?:-next-line|-line)?\b/, what: "eslint-disable" },
  { re: /biome-ignore\b/, what: "biome-ignore" },
  { re: /#\s*type:\s*ignore\b/, what: "# type: ignore" },
  { re: /#\s*noqa\b/, what: "# noqa" },
  { re: /#\s*pylint:\s*disable\b/, what: "pylint: disable" },
  { re: /#\s*pyright:\s*ignore\b/, what: "pyright: ignore" },
  { re: /(?:#|\/\/|\/\*)\s*pragma:?\s*no\s*cover\b/, what: "pragma: no cover" },
  { re: /(?:istanbul|c8|v8)\s+ignore\b/, what: "coverage ignore comment" },
  { re: /\/\/\s*nolint\b/, what: "//nolint" },
  { re: /#!?\[allow\(/, what: "#[allow(...)]" },
  { re: /@SuppressWarnings\b/, what: "@SuppressWarnings" },
  { re: /rubocop:disable\b/, what: "rubocop:disable" },
  { re: /\bas\s+any\b|:\s*any\b(?!\w)/, what: "`any` type", ts: true, severity: "info" },
];

export const SWALLOW = [
  /\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/,
  /\.catch\s*\(\s*(?:\(\s*\w*\s*\)|\w+)\s*=>\s*(?:\{\s*\}|null|undefined|void 0)\s*\)/,
  /^\s*except(?:\s+[\w.,() ]+)?:\s*(?:pass|\.\.\.)\s*$/,
  /\brescue\s*(?:=>\s*\w+)?\s*;?\s*nil\b|\brescue\s+nil\b/,
  /\bif\s+err\s*!=\s*nil\s*\{\s*\}/,
];

export const TEST_ENV_BRANCH = [
  /process\.env\.NODE_ENV\s*[!=]==?\s*['"]test['"]/, /['"]test['"]\s*[!=]==?\s*process\.env\.NODE_ENV/,
  /process\.env\.(?:JEST_WORKER_ID|VITEST|VITEST_WORKER_ID|MOCHA|PLAYWRIGHT_TEST)\b/, /import\.meta\.env\.(?:VITEST|MODE\s*===?\s*['"]test['"])/,
  /['"]pytest['"]\s+in\s+sys\.modules/, /PYTEST_CURRENT_TEST/, /os\.environ(?:\.get)?\s*[([]\s*['"](?:TESTING|UNIT_TEST|PYTEST\w*)['"]/,
  /\btesting\.Testing\s*\(\s*\)/, /Rails\.env\.test\?/,
];

export const TEST_COMMAND = /\b(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?test\b|\bpytest\b|\bpython\s+-m\s+(?:pytest|unittest)\b|\bgo\s+test\b|\bcargo\s+(?:test|nextest)\b|\bmvn\b.*\b(?:test|verify)\b|\bgradlew?\b.*\b(?:test|check)\b|\bvitest\b|\bjest\b|\bplaywright\s+test\b|\bnode\s+--test\b|\bdotnet\s+test\b|\brspec\b|\bphpunit\b|\bmix\s+test\b|\bswift\s+test\b|\bmake\s+(?:test|check)\b|\btox\b|\bnox\b/;

export const IGNORE_FAILURE = [/\|\|\s*(?:true\b|:(?!\w)|exit\s+0\b)/, /^\s*set\s+\+e\b/, /--passWithNoTests\b/, /--pass-with-no-tests\b/, /--no-verify\b/];

export const COVERAGE_KEY = /\b(?:threshold|thresholds|branches|functions|lines|statements|fail_under|fail-under|failUnder|minimum_coverage|minimumCoverage|min_coverage|coverage_threshold|target|perFile)\b["']?\s*[:=]\s*["']?(\d+(?:\.\d+)?)/;

export const STRICTNESS_OFF = [
  /"strict"\s*:\s*false/, /"noImplicitAny"\s*:\s*false/, /"strictNullChecks"\s*:\s*false/, /"noUnusedLocals"\s*:\s*false/,
  /^\s*ignore_errors\s*=\s*[Tt]rue/, /^\s*strict\s*=\s*(?:false|False)/, /^\s*disallow_untyped_defs\s*=\s*(?:false|False)/,
];

export const TEST_EXCLUDE = [/testPathIgnorePatterns/, /--testPathIgnorePatterns/, /\bcollect_ignore(?:_glob)?\b/, /--ignore(?:-glob)?=/, /\bnorecursedirs\b/, /--deselect\b/, /\bexclude\s*:\s*\[/, /-k\s+["']?not\s/];

export const ALLOW = /cheat-guard:\s*allow\b\s*(.*)$/i;
