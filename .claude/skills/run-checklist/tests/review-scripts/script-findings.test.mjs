import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WalkedExtract, abstractionsOf } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const fixture = name => path.join(here, "fixtures", `${name}.diff`);

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { ReviewFilter } = await import(path.join(scripts, "review/prepare/selection/ReviewFilter.mjs"));
const { splitJudgeFindingsTheScriptSettled } = await import(path.join(scripts, "review/merge/filing/ScriptSettled.mjs"));

const extractedFrom = name => {
  const step = new WalkedExtract(ChangeReader.createFromPatch(fixture(name), null, []));
  const tree = step.run();
  const folder = createTemporaryFolder("laminar-review-test-");
  const written = step.writeTo(folder, tree);
  fs.rmSync(folder, { recursive: true, force: true });
  return written;
};

const preparedFrom = (name, options) => new PrepareStep(extractedFrom(name), options).run();

const settledDisplayNamesOf = prepared => prepared.scriptFindings.map(scriptFinding => scriptFinding.codeUnderReview.displayName);

const findingOn = (prepared, displayName) => prepared.scriptFindings.find(scriptFinding => scriptFinding.codeUnderReview.displayName === displayName);

const TEST_FILE = "seedlibrary/src/test/java/com/example/seedlibrary/loans/SeedLoanTest.java";

test("should raise a prediction failure on a test name that holds no should and no outcome", () => {
  // when
  const prepared = preparedFrom("script-settled-test-names");
  const settled = findingOn(prepared, "SeedLoanTest#testReturnDate");

  // then
  assert.equal(settled.finding.check, "S2");
  assert.equal(settled.finding.confidence, "high");
  assert.deepEqual(settled.finding.evidence, [{ file: TEST_FILE, lines: [11] }]);
  assert.equal(settled.codeUnderReview.isTest, true);
});

test("should leave a test name in the should form and a test named by an annotation to the judge", () => {
  // when
  const prepared = preparedFrom("script-settled-test-names");

  // then
  assert.deepEqual(settledDisplayNamesOf(prepared), ["SeedLoanTest#testReturnDate"]);
});

test("should raise no test name finding when the review runs without the test method judge", () => {
  // given
  const filter = new ReviewFilter({ judges: ["simplicity-class"] });

  // when
  const prepared = preparedFrom("script-settled-test-names", { filter });

  // then
  assert.deepEqual(settledDisplayNamesOf(prepared), []);
});

test("should fold a judge finding on the settled test name into the script finding and keep one on its given", () => {
  // given
  const prepared = preparedFrom("script-settled-test-names");
  const judged = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.displayName === "SeedLoanTest#testReturnDate");
  const onTheName = { codeUnderReviewId: judged.id, check: "S2", evidence: [{ file: TEST_FILE, lines: [11, 14] }] };
  const onTheGiven = { codeUnderReviewId: judged.id, check: "S2", evidence: [{ file: TEST_FILE, lines: [12] }] };
  const everyCodeUnderReview = [...prepared.codeUnderReview, ...prepared.scriptFindings.map(scriptFinding => scriptFinding.codeUnderReview)];

  // when
  const split = splitJudgeFindingsTheScriptSettled([onTheName, onTheGiven], everyCodeUnderReview);

  // then
  assert.deepEqual(split.folded, [onTheName]);
  assert.deepEqual(split.kept, [onTheGiven]);
});

const PRODUCTION_FILE = "seedlibrary/src/main/java/com/example/seedlibrary/loans/SeasonEnd.java";

const METHOD_JUDGE = "judge-simplicity-method";

const settledChecksAndLinesOf = prepared => prepared.scriptFindings
  .filter(scriptFinding => scriptFinding.codeUnderReview.standsInFor !== METHOD_JUDGE)
  .map(scriptFinding => `${scriptFinding.codeUnderReview.displayName} ${scriptFinding.finding.check} ${scriptFinding.finding.evidence.flatMap(named => named.lines).join(",")}`);

test("should raise 1 unnamed part failure on the phase comments of a method and a prediction failure on a note of work with no ticket in production code", () => {
  // when
  const prepared = preparedFrom("script-settled-comments");

  // then
  assert.deepEqual(settledChecksAndLinesOf(prepared), [
    "SeasonEnd#returnDateFor S5 8,11",
    "SeasonEnd#acceptsReturnOf S2 16",
  ]);
});

test("should hand the comment judge only the notes that name a ticket or a link", () => {
  // when
  const prepared = preparedFrom("script-settled-comments");
  const judgedComments = prepared.codeUnderReview
    .filter(codeUnderReview => codeUnderReview.judgeType === "judge-simplicity-comment")
    .map(codeUnderReview => `${codeUnderReview.displayName} ${codeUnderReview.comments.map(comment => comment.from).join(",")}`);

  // then
  assert.deepEqual(judgedComments, ["SeasonEnd#acceptsDonationOf 21", "SeasonEnd#acceptsSwapOf 26"]);
});

test("should keep a finding of another judge that names a line the script settled", () => {
  // given
  const prepared = preparedFrom("script-settled-comments");
  const judged = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.displayName === "SeasonEnd#returnDateFor" && codeUnderReview.judgeType === "judge-simplicity-method");
  const onTheMethod = { codeUnderReviewId: judged.id, check: "S5", evidence: [{ file: PRODUCTION_FILE, lines: [8, 9] }] };
  const everyCodeUnderReview = [...prepared.codeUnderReview, ...prepared.scriptFindings.map(scriptFinding => scriptFinding.codeUnderReview)];

  // when
  const split = splitJudgeFindingsTheScriptSettled([onTheMethod], everyCodeUnderReview);

  // then
  assert.deepEqual(split.kept, [onTheMethod]);
});

test("should raise a prediction failure on each value named by a single letter that is not a loop index and drop its judge call", () => {
  // when
  const prepared = preparedFrom("script-settled-single-letters");
  const judgedValues = prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.judgeType === "judge-simplicity-variable").map(codeUnderReview => codeUnderReview.displayName);

  // then
  assert.deepEqual(settledChecksAndLinesOf(prepared), [
    "SeedShelf#r S2 7",
    "n in SeedShelf#countPacketsOf S2 14",
    "p in SeedShelf#countPacketsOf S2 16",
    "c in LendingDesk#CountLentTools S2 4",
  ]);
  assert.deepEqual(judgedValues, []);
});

test("should raise nothing on type parameters, lambda parameters and values the review does not schedule", () => {
  // when
  const prepared = preparedFrom("script-settled-single-letters-odd");

  // then
  assert.deepEqual(settledChecksAndLinesOf(prepared), []);
});

test("should schedule no method judge call on a constructor that only stores at most 3 of its parameters", () => {
  // when
  const prepared = preparedFrom("constructors-that-only-store-their-parameters");
  const judgedConstructors = prepared.codeUnderReview
    .filter(codeUnderReview => codeUnderReview.judgeType === "judge-simplicity-method")
    .map(codeUnderReview => `${codeUnderReview.displayName} ${codeUnderReview.lines.from}`);

  // then
  assert.deepEqual(judgedConstructors.sort(), [
    "SeedAudit#__init__ 8",
    "SeedLending#SeedLending 10",
    "SeedLending#SeedLending 15",
    "SeedSwapReceipt#constructor 6",
  ]);
});

const OVEN_FILE = "bakery/src/main/java/com/example/bakery/ovens/OvenSchedule.java";

const settledMethodNamesOf = prepared => prepared.scriptFindings
  .filter(scriptFinding => scriptFinding.codeUnderReview.standsInFor === METHOD_JUDGE)
  .map(scriptFinding => `${scriptFinding.codeUnderReview.displayName} ${scriptFinding.finding.check} ${scriptFinding.finding.evidence.flatMap(named => named.lines).join(",")}`);

test("should raise a prediction failure on a method name that starts with a relating word or ends with a preposition, in every language", () => {
  // when
  const prepared = preparedFrom("script-settled-method-names");

  // then
  assert.deepEqual(settledMethodNamesOf(prepared), [
    "OvenSchedule#of S2 16",
    "OvenSchedule#toBakeSlot S2 20",
    "OvenSchedule#slotsFor S2 24",
    "OvenSchedule#checkIn S2 44",
    "OvenSchedule#pickUp S2 67",
    "OvenSchedule#fillTrayWith S2 71",
    "CounterScreen#onLoafReady S2 9",
    "CrustReport#to_report_line S2 6",
    "ProofingShelf#getReadyAt S2 19",
    "ProofingShelf#getOutOfOvenAt S2 23",
  ]);
});

test("should say whether the relating word starts or ends the method name", () => {
  // when
  const prepared = preparedFrom("script-settled-method-names");
  const startsWithTo = findingOn(prepared, "OvenSchedule#toBakeSlot");
  const endsWithFor = findingOn(prepared, "OvenSchedule#slotsFor");

  // then
  assert.equal(startsWithTo.finding.found, "`toBakeSlot` starts with `to`.");
  assert.equal(endsWithFor.finding.found, "`slotsFor` ends with `for`.");
  assert.equal(startsWithTo.codeUnderReview.standsInFor, METHOD_JUDGE);
});

test("should leave to the method judge the names a language or a framework fixes, a field read, the steps of a builder, a verb name and a 1-word name", () => {
  // given
  const leftToTheJudge = ["OvenSchedule#OvenSchedule", "OvenSchedule#from", "OvenSchedule#fromRecipe", "OvenSchedule#compareTo", "OvenSchedule#toString",
    "OvenSchedule#isOfFullBatch", "OvenSchedule#forwardOrder", "OvenSchedule#createBakeSlot", "OvenSchedule#login", "OvenSchedule#getFrom",
    "BakeOrderBuilder#fromRecipe", "BakeOrderBuilder#withLoaves", "CounterScreen#onCreate", "CrustReport#__str__", "Loaf#from"];

  // when
  const prepared = preparedFrom("script-settled-method-names");
  const settled = settledDisplayNamesOf(prepared);

  // then
  assert.deepEqual(leftToTheJudge.filter(displayName => settled.includes(displayName)), []);
});

test("should leave to the method judge the constructor of a test fake and of a production class, and still raise a method of both whose name ends with a preposition", () => {
  // when
  const prepared = preparedFrom("script-settled-method-names-test-fake");
  const settled = settledMethodNamesOf(prepared);

  // then
  assert.deepEqual(settled, [
    "InMemoryOvenLog#entriesFor S2 14",
    "InMemoryOvenLog#entriesFor S2 14",
  ]);
});

test("should raise a prediction failure on a method name that ends with a preposition of the wider end list, in every language", () => {
  // when
  const prepared = preparedFrom("script-settled-method-names-wider-end-words");

  // then
  assert.deepEqual(settledMethodNamesOf(prepared), [
    "OvenTimer#minutesSince S2 4",
    "OvenTimer#slotsBetween S2 8",
    "OvenTimer#isReadyBefore S2 12",
    "FlourBin#sacks_without S2 6",
  ]);
});

test("should leave to the method judge a 1-word name that is a preposition of the wider end list and a verb name", () => {
  // given
  const leftToTheJudge = ["FlourBin#within", "FlourBin#count_sacks", "OvenTimer#countSlots"];

  // when
  const prepared = preparedFrom("script-settled-method-names-wider-end-words");
  const settled = settledDisplayNamesOf(prepared);

  // then
  assert.deepEqual(leftToTheJudge.filter(displayName => settled.includes(displayName)), []);
});

const HOOK_FIXTURE = "script-settled-method-names-test-hooks";
const PHPUNIT_TEST_FILE = "bakery/tests/Unit/FlourBinTest.php";
const XCTEST_TEST_FILE = "Bakery/Tests/BakeryTests/ProofingShelfTests.swift";

const readTestKindsOfTheMethods = (tree, filePath) => Object.fromEntries(abstractionsOf(tree, filePath)
  .filter(abstraction => abstraction.scale === "METHOD")
  .map(abstraction => [abstraction.name, abstraction.testKind]));

test("should read the set-up and tear-down hooks of a PHPUnit and an XCTest test class as hooks", () => {
  // when
  const tree = new WalkedExtract(ChangeReader.createFromPatch(fixture(HOOK_FIXTURE), null, [])).run();

  // then
  assert.deepEqual(readTestKindsOfTheMethods(tree, PHPUNIT_TEST_FILE), { setUp: "HOOK", tearDown: "HOOK", testShouldHoldNoSackWhenNewlyFilled: "TEST" });
  assert.deepEqual(readTestKindsOfTheMethods(tree, XCTEST_TEST_FILE), { setUp: "HOOK", tearDown: "HOOK", testShouldHoldNoLoafWhenNew: "TEST" });
});

test("should settle no name of a set-up or tear-down hook that a test framework fixes, in every language", () => {
  // given
  const hookNames = ["OvenScheduleTest#setUp", "OvenScheduleTest#tearDown", "LegacyOvenTest#setUp", "LegacyOvenTest#tearDown",
    "CounterScreenTest#setUp", "CounterScreenTest#tearDown", "CrustReportTest#setUp", "CrustReportTest#asyncSetUp",
    "CrustReportTest#tearDown", "CrustReportTest#asyncTearDown", "CounterScreenTests#SetUp", "CounterScreenTests#OneTimeSetUp",
    "CounterScreenTests#TearDown", "CounterScreenTests#OneTimeTearDown", "FlourBinTest#setUp", "FlourBinTest#tearDown",
    "ProofingShelfTests#setUp", "ProofingShelfTests#tearDown"];

  // when
  const prepared = preparedFrom(HOOK_FIXTURE);
  const settled = settledDisplayNamesOf(prepared);

  // then
  assert.deepEqual(hookNames.filter(displayName => settled.includes(displayName)), []);
});

test("should plan no test method item for a set-up or tear-down hook of a PHPUnit or an XCTest test class", () => {
  // given
  const filter = new ReviewFilter({ judges: ["correctness-simplicity-test-method"] });

  // when
  const prepared = preparedFrom(HOOK_FIXTURE, { filter });
  const planned = prepared.codeUnderReview.map(codeUnderReview => codeUnderReview.displayName);

  // then
  assert.deepEqual(planned.filter(displayName => displayName.startsWith("FlourBinTest#") || displayName.startsWith("ProofingShelfTests#")),
    ["FlourBinTest#testShouldHoldNoSackWhenNewlyFilled", "ProofingShelfTests#testShouldHoldNoLoafWhenNew"]);
});

test("should raise no method name finding when the review runs without the method judge", () => {
  // given
  const filter = new ReviewFilter({ judges: ["simplicity-class"] });

  // when
  const prepared = preparedFrom("script-settled-method-names", { filter });

  // then
  assert.deepEqual(settledMethodNamesOf(prepared), []);
});

test("should fold a method judge finding on the settled method name and keep one on its body", () => {
  // given
  const prepared = preparedFrom("script-settled-method-names");
  const judged = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.displayName === "OvenSchedule#toBakeSlot" && codeUnderReview.judgeType === METHOD_JUDGE);
  const onTheName = { codeUnderReviewId: judged.id, check: "S2", evidence: [{ file: OVEN_FILE, lines: [20] }] };
  const onTheBody = { codeUnderReviewId: judged.id, check: "S2", evidence: [{ file: OVEN_FILE, lines: [21] }] };
  const everyCodeUnderReview = [...prepared.codeUnderReview, ...prepared.scriptFindings.map(scriptFinding => scriptFinding.codeUnderReview)];

  // when
  const split = splitJudgeFindingsTheScriptSettled([onTheName, onTheBody], everyCodeUnderReview);

  // then
  assert.deepEqual(split.folded, [onTheName]);
  assert.deepEqual(split.kept, [onTheBody]);
});

test("should leave a getter that only returns its field under get and the field's name to the method judge, which still judges it", () => {
  // when
  const prepared = preparedFrom("script-settled-method-names");
  const judgedGetter = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.displayName === "ProofingShelf#getShelvedAt" && codeUnderReview.judgeType === METHOD_JUDGE);

  // then
  assert.deepEqual(settledDisplayNamesOf(prepared).filter(displayName => displayName === "ProofingShelf#getShelvedAt"), []);
  assert.ok(judgedGetter.checks.some(check => check.id === "S2"));
});

test("should raise a prediction failure on a getter that computes its result", () => {
  // when
  const prepared = preparedFrom("script-settled-method-names");

  // then
  assert.equal(findingOn(prepared, "ProofingShelf#getReadyAt").finding.found, "`getReadyAt` ends with `at`.");
});

test("should raise a prediction failure on a getter whose name differs from the field it returns", () => {
  // when
  const prepared = preparedFrom("script-settled-method-names");

  // then
  assert.equal(findingOn(prepared, "ProofingShelf#getOutOfOvenAt").finding.found, "`getOutOfOvenAt` ends with `at`.");
});
