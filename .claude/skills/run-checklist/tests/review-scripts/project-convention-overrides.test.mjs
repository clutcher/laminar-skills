import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const fixture = name => path.join(here, "fixtures", `${name}.diff`);

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { readProjectOverrides, findTheProjectOverride } = await import(path.join(scripts, "review/prepare/settled/ProjectConventions.mjs"));
const { splitJudgeFindingsTheScriptSettled } = await import(path.join(scripts, "review/merge/filing/ScriptSettled.mjs"));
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

const extractedFrom = name => {
  const step = new WalkedExtract(ChangeReader.createFromPatch(fixture(name), null, []));
  const tree = step.run();
  const folder = createTemporaryFolder("laminar-review-test-");
  return step.writeTo(folder, tree);
};

const preparedIn = (name, repository) => new PrepareStep({ ...extractedFrom(name), mode: "REPOSITORY", target: repository }).run();

const findOn = (prepared, displayName) => prepared.scriptFindings.find(scriptFinding => scriptFinding.codeUnderReview.displayName === displayName);

const listEveryCodeUnderReview = prepared => [...prepared.codeUnderReview, ...prepared.scriptFindings.map(scriptFinding => scriptFinding.codeUnderReview)];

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
  const settled = findOn(preparedIn("script-settled-test-names", repository), "SeedLoanTest#testReturnDate");

  // then
  assert.equal(settled.finding.overriddenBy, "project tests.md §1");
  assert.equal(settled.finding.overrides, "code-style tests.md §9");
  assert.equal(settled.codeUnderReview.overriddenBy, "project tests.md §1");
});

test("should keep the script finding on a test name with no should where no project file overrides it", () => {
  // given
  const repository = writeTheConventions({ "values.md": FACTORIES_FILE });

  // when
  const settled = findOn(preparedIn("script-settled-test-names", repository), "SeedLoanTest#testReturnDate");

  // then
  assert.equal(settled.finding.overriddenBy, undefined);
});

test("should mark the script finding on a method name with a relating word as overridden where a project file overrides the verb-first rule", () => {
  // given
  const repository = writeTheConventions({ "values.md": FACTORIES_FILE });

  // when
  const prepared = preparedIn("script-settled-method-names", repository);

  // then
  assert.equal(findOn(prepared, "OvenSchedule#of").finding.overriddenBy, "project values.md §1");
  assert.equal(findOn(prepared, "OvenSchedule#toBakeSlot").finding.overriddenBy, "project values.md §1");
});

test("should leave out a method judge finding at the overridden name that names the relating word, also with a line of the body, and keep one on another ground or only on the body", () => {
  // given
  const prepared = preparedIn("script-settled-method-names", writeTheConventions({ "values.md": FACTORIES_FILE }));
  const judged = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.displayName === "OvenSchedule#toBakeSlot" && codeUnderReview.judgeType === "judge-simplicity-method");
  const onTheName = { codeUnderReviewId: judged.id, check: "S2", summary: "The name starts with a relating word and no verb", evidence: [{ file: OVEN_FILE, lines: [20] }] };
  const onTheNameAndTheBody = { codeUnderReviewId: judged.id, check: "S2", summary: "`toBakeSlot` starts with `to`, so it states no work", evidence: [{ file: OVEN_FILE, lines: [20, 21] }] };
  const onAWriteTheNameHides = { codeUnderReviewId: judged.id, check: "S2", summary: "The name predicts a query, but the body also saves the slot", evidence: [{ file: OVEN_FILE, lines: [20, 21] }] };
  const onTheBody = { codeUnderReviewId: judged.id, check: "S2", summary: "The line hides a relating word", evidence: [{ file: OVEN_FILE, lines: [21] }] };
  const marks = { overriddenBy: "project values.md §1", overrides: "code-style naming.md §3" };

  // when
  const split = splitJudgeFindingsTheScriptSettled([onTheName, onTheNameAndTheBody, onAWriteTheNameHides, onTheBody], listEveryCodeUnderReview(prepared));

  // then
  assert.deepEqual(split.leftOutByTheProject, [{ ...onTheName, ...marks }, { ...onTheNameAndTheBody, ...marks }]);
  assert.deepEqual(split.folded, []);
  assert.deepEqual(split.kept, [onAWriteTheNameHides, onTheBody]);
});

const SHORT_NAMES_FILE = `# Names

Contents: 1. Single letters in short functions

## 1. Single letters in short functions

Name the parameter of a function passed to a call by its first letter.

- Overrides: code-style naming.md §2
`;

test("should keep the script finding on a value named by a single letter, and the judge findings that call it abbreviated, where a project file overrides the single-letter rule", () => {
  // given
  const prepared = preparedIn("script-settled-single-letters", writeTheConventions({ "names.md": SHORT_NAMES_FILE }));
  const settled = findOn(prepared, "n in SeedShelf#countPacketsOf");
  const onTheAbbreviation = { codeUnderReviewId: settled.codeUnderReview.id, check: "S2", summary: "`n` is a single letter, an abbreviated name", evidence: [{ file: settled.codeUnderReview.path, lines: [14] }] };

  // when
  const split = splitJudgeFindingsTheScriptSettled([onTheAbbreviation], listEveryCodeUnderReview(prepared));

  // then
  assert.equal(settled.finding.overriddenBy, undefined);
  assert.equal(settled.codeUnderReview.formWords, undefined);
  assert.deepEqual(split.leftOutByTheProject, []);
});

test("should mark only the override on the script finding, and the words of the form only on its code under review", () => {
  // given
  const repository = writeTheConventions({ "values.md": FACTORIES_FILE });

  // when
  const settled = findOn(preparedIn("script-settled-method-names", repository), "OvenSchedule#toBakeSlot");

  // then
  assert.deepEqual(Object.keys(settled.finding).filter(key => ["overriddenBy", "overrides", "formWords", "judgeFilesTheFormItself"].includes(key)), ["overriddenBy", "overrides"]);
  assert.match("`toBakeSlot` starts with `to`", new RegExp(settled.codeUnderReview.formWords, "i"));
  assert.equal(settled.codeUnderReview.judgeFilesTheFormItself, true);
});

test("should leave out a test method judge finding that names only the overridden test name and its should form, and keep one that also names its given or another ground", () => {
  // given
  const prepared = preparedIn("script-settled-test-names", writeTheConventions({ "tests.md": TEST_NAMES_FILE }));
  const judged = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.displayName === "SeedLoanTest#testReturnDate");
  const onTheName = { codeUnderReviewId: judged.id, check: "S2", summary: "The name holds no should form", evidence: [{ file: TEST_FILE, lines: [11] }] };
  const onTheNameAndTheGiven = { codeUnderReviewId: judged.id, check: "S2", summary: "The name holds no should form", evidence: [{ file: TEST_FILE, lines: [11, 12] }] };
  const onAMissingCondition = { codeUnderReviewId: judged.id, check: "S2", summary: "The name states no condition", evidence: [{ file: TEST_FILE, lines: [11] }] };

  // when
  const split = splitJudgeFindingsTheScriptSettled([onTheName, onTheNameAndTheGiven, onAMissingCondition], listEveryCodeUnderReview(prepared));

  // then
  assert.deepEqual(split.leftOutByTheProject, [{ ...onTheName, overriddenBy: "project tests.md §1", overrides: "code-style tests.md §9" }]);
  assert.deepEqual(split.kept, [onTheNameAndTheGiven, onAMissingCondition]);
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

test("should name each result a project convention left out in the evidence report, and add no section where none was left out", () => {
  // given
  const leftOut = { check: "S2", summary: "`of` starts with `of`", evidence: [{ file: OVEN_FILE, lines: [16] }], overriddenBy: "project values.md §1", overrides: "code-style naming.md §3" };
  const shared = { banner: "# Review", changeSummary: "A change", settled: { kept: [], considered: [], rejected: [], unmatchedVerdicts: [], notVerified: [], notSentToTheRefuter: [] }, sweep: { noFindingByAJudgeChecks: [], noFindingByTheScreenChecks: [], failedChecks: [], selected: 0, withAFinding: 0, noFindingByAJudge: 0, noFindingByTheScreen: 0, failed: 0 }, excluded: [] };

  // when
  const withOne = buildEvidenceReport({ ...shared, leftOutByTheProject: [leftOut] });
  const withNone = buildEvidenceReport(shared);

  // then
  assert.match(withOne, /## Left out by a project convention\n\n- `bakery\/src\/main\/java\/com\/example\/bakery\/ovens\/OvenSchedule\.java:16`, S2: `of` starts with `of`; `project values\.md §1` overrides `code-style naming\.md §3`/);
  assert.doesNotMatch(withNone, /Left out by a project convention/);
});
