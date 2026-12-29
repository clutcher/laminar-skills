import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scripts } from "./scratch-change.mjs";
import { planTheReviewOfAPatch } from "./review-of-a-change-fixture.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = name => path.join(here, "fixtures", `${name}.diff`);

const { getScriptCheck } = await import(path.join(scripts, "review/findings/ScriptChecks.mjs"));
const { splitByWhatTheScriptSettled } = await import(path.join(scripts, "review/findings/groups/SettledByTheScript.mjs"));
const { readProjectOverrides, findTheProjectOverride } = await import(path.join(scripts, "review/judges/settled/ProjectConventions.mjs"));
const { ConventionsPathsStop } = await import(path.join(scripts, "files/ConventionsPaths.mjs"));
const { buildEvidenceReport } = await import(path.join(scripts, "review/render/reports/EvidenceReport.mjs"));

const TEST_FILE = "seedlibrary/src/test/java/com/example/seedlibrary/loans/SeedLoanTest.java";
const OVEN_FILE = "bakery/src/main/java/com/example/bakery/ovens/OvenSchedule.java";

const TEST_NAMES_FILE = `---
paths:
  - "seedlibrary/src/test/**/*.java"
---
# Tests

Contents: 1. Test names of method, condition and outcome

## 1. Test names of method, condition and outcome

Name each test by the method it calls, the condition and the outcome, joined by underscores.

- Overrides: code-style tests.md §9
`;

const FACTORIES_FILE = `# Value types

Contents: 1. A plain factory named of · 2. Money in 1 type

## 1. A plain factory named of

Name the static factory of a value type of, as the standard library does.

- Overrides: code-style naming.md §3

## 2. Money in 1 type

Hold every amount as Money.
`;

const writeTheConventions = files => {
  const repository = createTemporaryFolder("laminar-conventions-test-");
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(repository, ".claude/rules/conventions", name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  return repository;
};

// The review reads the change from a patch, and the project conventions from the repository.
const planIn = (name, repository) => {
  const review = planTheReviewOfAPatch(fixture(name));
  Object.assign(review.runFacts, { mode: "REPOSITORY", target: repository });
  return review;
};

const findOn = (review, scriptCheck, shownName) => review.listFoundByTheScript(scriptCheck).find(found => found.shownName === shownName);

const readFindingOfTheScript = ({ citations, ...found }) => ({ ...found, citedLines: citations.map(({ field, place, text }) => ({ field, file: place.source, line: place.fromLine, text })) });

// A finding of the judge that the script check stands in for, on what the script found.
const createJudgeFinding = (found, { summary, lines }) => ({
  judgeType: getScriptCheck(found.scriptCheck).standsInFor, recordId: found.recordId, checkId: "S2", summary,
  citedLines: lines.map(line => ({ field: "evidence", file: found.citations[0].place.source, line, text: "a line" })),
});

const splitFindings = (found, findings) => splitByWhatTheScriptSettled(findings, [readFindingOfTheScript(found)]);

test("should read each override of a project conventions file with its project id and its paths", () => {
  // given
  const repository = writeTheConventions({ "testing/tests.md": TEST_NAMES_FILE, "values.md": FACTORIES_FILE });

  // when
  const overrides = readProjectOverrides(repository);

  // then
  assert.deepEqual(overrides, [
    { project: "project testing/tests.md §1", codeStyle: "code-style tests.md §9", paths: ["seedlibrary/src/test/**/*.java"] },
    { project: "project values.md §1", codeStyle: "code-style naming.md §3", paths: [] },
  ]);
});

test("should read no override where the repository has no conventions folder or a rule names no override", () => {
  // given
  const withNoFolder = createTemporaryFolder("laminar-conventions-test-");
  const withNoOverride = writeTheConventions({ "values.md": FACTORIES_FILE.replace("- Overrides: code-style naming.md §3", "") });

  // when
  const overrides = [...readProjectOverrides(withNoFolder), ...readProjectOverrides(withNoOverride), ...readProjectOverrides(null)];

  // then
  assert.deepEqual(overrides, []);
});

test("should apply an override only to a file its paths match", () => {
  // given
  const overrides = readProjectOverrides(writeTheConventions({ "tests.md": TEST_NAMES_FILE }));

  // when
  const inTheTests = findTheProjectOverride(overrides, "code-style tests.md §9", TEST_FILE);
  const inAnotherFolder = findTheProjectOverride(overrides, "code-style tests.md §9", "bakery/src/test/java/OvenTest.java");
  const ofAnotherRule = findTheProjectOverride(overrides, "code-style naming.md §3", TEST_FILE);

  // then
  assert.equal(inTheTests.project, "project tests.md §1");
  assert.equal(inAnotherFolder, null);
  assert.equal(ofAnotherRule, null);
});

test("should mark the script finding on a test name with no should as overridden where a project file overrides the test name form", () => {
  // given
  const repository = writeTheConventions({ "tests.md": TEST_NAMES_FILE });

  // when
  const { leftOutByTheProject } = findOn(planIn("script-settled-test-names", repository), "testNameWithNoShould", "SeedLoanTest#testReturnDate");

  // then
  assert.equal(leftOutByTheProject.rule, "project tests.md §1");
  assert.equal(leftOutByTheProject.overrides, "code-style tests.md §9");
});

test("should keep the script finding on a test name with no should where no project file overrides it", () => {
  // given
  const repository = writeTheConventions({ "values.md": FACTORIES_FILE });

  // when
  const settled = findOn(planIn("script-settled-test-names", repository), "testNameWithNoShould", "SeedLoanTest#testReturnDate");

  // then
  assert.ok(settled);
  assert.equal(settled.leftOutByTheProject, undefined);
});

test("should mark the script finding on a method name with a relating word as overridden where a project file overrides the verb-first rule", () => {
  // given
  const repository = writeTheConventions({ "values.md": FACTORIES_FILE });

  // when
  const review = planIn("script-settled-method-names", repository);

  // then
  assert.equal(findOn(review, "methodNameWithARelatingWord", "OvenSchedule#of").leftOutByTheProject.rule, "project values.md §1");
  assert.equal(findOn(review, "methodNameWithARelatingWord", "OvenSchedule#toBakeSlot").leftOutByTheProject.rule, "project values.md §1");
});

test("should leave out a method judge finding at the overridden name that names the relating word, also with a line of the body, and keep one on another ground or only on the body", () => {
  // given
  const found = findOn(planIn("script-settled-method-names", writeTheConventions({ "values.md": FACTORIES_FILE })), "methodNameWithARelatingWord", "OvenSchedule#toBakeSlot");
  const onTheName = createJudgeFinding(found, { summary: "The name starts with a relating word and no verb", lines: [20] });
  const onTheNameAndTheBody = createJudgeFinding(found, { summary: "`toBakeSlot` starts with `to`, so it states no work", lines: [20, 21] });
  const onAWriteTheNameHides = createJudgeFinding(found, { summary: "The name predicts a query, but the body also saves the slot", lines: [20, 21] });
  const onTheBody = createJudgeFinding(found, { summary: "The line hides a relating word", lines: [21] });

  // when
  const split = splitFindings(found, [onTheName, onTheNameAndTheBody, onAWriteTheNameHides, onTheBody]);

  // then
  const { leftOutByTheProject } = found;
  assert.deepEqual([leftOutByTheProject.rule, leftOutByTheProject.overrides], ["project values.md §1", "code-style naming.md §3"]);
  assert.deepEqual(split.leftOutByTheProject, [{ ...onTheName, leftOutByTheProject }, { ...onTheNameAndTheBody, leftOutByTheProject }]);
  assert.deepEqual(split.folded, []);
  assert.deepEqual(split.kept, [onAWriteTheNameHides, onTheBody]);
});

test("should leave out a test method judge finding that names only the overridden test name and its should form, and keep one that also names its given or another ground", () => {
  // given
  const found = findOn(planIn("script-settled-test-names", writeTheConventions({ "tests.md": TEST_NAMES_FILE })), "testNameWithNoShould", "SeedLoanTest#testReturnDate");
  const onTheName = createJudgeFinding(found, { summary: "The name holds no should form", lines: [11] });
  const onTheNameAndTheGiven = createJudgeFinding(found, { summary: "The name holds no should form", lines: [11, 12] });
  const onAMissingCondition = createJudgeFinding(found, { summary: "The name states no condition", lines: [11] });

  // when
  const split = splitFindings(found, [onTheName, onTheNameAndTheGiven, onAMissingCondition]);

  // then
  assert.deepEqual(split.leftOutByTheProject, [{ ...onTheName, leftOutByTheProject: found.leftOutByTheProject }]);
  assert.deepEqual(split.kept, [onTheNameAndTheGiven, onAMissingCondition]);
});

const SHORT_NAMES_FILE = `# Names

Contents: 1. Single letters in short functions

## 1. Single letters in short functions

Name the parameter of a function passed to a call by its first letter.

- Overrides: code-style naming.md §2
`;

test("should keep the script finding on a value named by a single letter where a project file overrides the single-letter rule", () => {
  // when
  const review = planIn("script-settled-single-letters", writeTheConventions({ "names.md": SHORT_NAMES_FILE }));
  const settled = findOn(review, "singleLetterName", "n in SeedShelf#countPacketsOf");

  // then
  assert.ok(settled);
  assert.equal(settled.leftOutByTheProject, undefined);
  const onTheAbbreviation = createJudgeFinding(settled, { summary: "`n` is a single letter, an abbreviated name", lines: [14] });
  assert.deepEqual(splitFindings(settled, [onTheAbbreviation]).leftOutByTheProject, []);
});

test("should keep the words of the form beside the override, so a finding of the judge on the same form is left out too", () => {
  // given
  const repository = writeTheConventions({ "values.md": FACTORIES_FILE });

  // when
  const { leftOutByTheProject } = findOn(planIn("script-settled-method-names", repository), "methodNameWithARelatingWord", "OvenSchedule#toBakeSlot");

  // then
  assert.match("`toBakeSlot` starts with `to`", new RegExp(leftOutByTheProject.formWords, "i"));
  assert.equal(getScriptCheck("methodNameWithARelatingWord").judgeFilesTheFormItself, true);
});

test("should read an inline list of paths with a brace glob as 1 path, and give a bullet under an unnumbered heading no section", () => {
  // given
  const inline = "---\npaths: [\"seedlibrary/src/**/*.{java,kt}\", \"docs/**\"]\n---\n## 1. Names\n\n- Overrides: code-style naming.md §3\n\n## Notes\n\n- Overrides: code-style tests.md §9\n";
  const overrides = readProjectOverrides(writeTheConventions({ "values.md": inline }));

  // when
  const inAKotlinFile = findTheProjectOverride(overrides, "code-style naming.md §3", "seedlibrary/src/main/Loan.kt");

  // then
  assert.deepEqual(overrides, [{ project: "project values.md §1", codeStyle: "code-style naming.md §3", paths: ["seedlibrary/src/**/*.{java,kt}", "docs/**"] }]);
  assert.equal(inAKotlinFile.project, "project values.md §1");
});

test("should apply an override only to the files that its paths name when the list has no white space before the dash", () => {
  // given
  const conventions = '---\npaths:\n- "seedlibrary/src/loans/**"\n---\n## 1. Names\n\n- Overrides: code-style naming.md §3\n';
  const overrides = readProjectOverrides(writeTheConventions({ "loans.md": conventions }));

  // when
  const findProjectRule = filePath => findTheProjectOverride(overrides, "code-style naming.md §3", filePath)?.project;

  // then
  assert.equal(findProjectRule("seedlibrary/src/loans/Loan.java"), "project loans.md §1");
  assert.equal(findProjectRule("seedlibrary/src/seeds/Seed.java"), undefined);
});

test("should stop and name the file and the line of the key when the paths of a file with an override name no path", () => {
  // given
  const repository = writeTheConventions({ "loans.md": "---\npaths:\n---\n## 1. Names\n\n- Overrides: code-style naming.md §3\n" });

  // when
  const read = () => readProjectOverrides(repository);

  // then
  assert.throws(read, error => error instanceof ConventionsPathsStop && error.message.startsWith(".claude/rules/conventions/loans.md:2 "));
});

test("should name each result a project convention left out in the evidence report, and add no section where none was left out", () => {
  // given
  const leftOut = { checkId: "S2", summary: "`of` starts with `of`", citedLines: [{ file: OVEN_FILE, line: 16 }], leftOutByTheProject: { rule: "project values.md §1", overrides: "code-style naming.md §3" } };
  const shared = { banner: "# Review", changeSummary: "A change", droppedVerdicts: [], settled: { kept: [], considered: [], rejected: [], notVerified: [], notSentToTheRefuter: [] }, sweep: { noFindingByAJudgeChecks: [], noFindingByTheScreenChecks: [], failedChecks: [], notJudgedChecks: [], selected: 0, withAFinding: 0, noFindingByAJudge: 0, noFindingByTheScreen: 0, failed: 0 }, excluded: [] };

  // when
  const withOne = buildEvidenceReport({ ...shared, leftOutByTheProject: [leftOut] });
  const withNone = buildEvidenceReport(shared);

  // then
  assert.match(withOne, /## Left out by a project convention\n\n- `bakery\/src\/main\/java\/com\/example\/bakery\/ovens\/OvenSchedule\.java:16`, S2: `of` starts with `of`; `project values\.md §1` overrides `code-style naming\.md §3`/);
  assert.doesNotMatch(withNone, /Left out by a project convention/);
});
