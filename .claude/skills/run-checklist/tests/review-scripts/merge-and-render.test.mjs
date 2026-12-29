import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { answerTheReview, createFileWithLinesAt, writeTheReports } from "./answered-review-fixture.mjs";
import { BOOK_FIXES } from "./book-fixes.mjs";
import { planTheReviewOfAChange, planTheReviewOfAPatch } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";
import { formatEveryItem } from "./settled-findings-fixture.mjs";

test.after(removeScratchRepositories);

const THE_FOLDER = "lending/src/main/java/com/example/lending";

const LEDGER_FILE = `${THE_FOLDER}/LoanLedger.java`;

const RATE_FILE = `${THE_FOLDER}/RatePolicy.java`;

const LEDGER_TEST_FILE = "lending/src/test/java/com/example/lending/LoanLedgerTest.java";

const PACKAGE_LINE = "1: package com.example.lending;";

const SETTLE_LINES = ["50: Money due = loan.due();", "51: boolean overdue = payments.isEmpty();", "52: if (overdue) ledger.mark(loan);"];

const createLedger = (settleLines = SETTLE_LINES) => createFileWithLinesAt(PACKAGE_LINE, "3: public class LoanLedger {", "4: private final List<Payment> payments;", "5: private final Ledger ledger;", "49: void settle(Loan loan) {", ...settleLines, "70: }", "71: }");

const LEDGER_WITH_THE_LINES_OF_SETTLE = createFileWithLinesAt(PACKAGE_LINE, "3: public class LoanLedger {", "4: private final List<Payment> payments;", "5: private final Ledger ledger;", "49: void settle(Loan loan) {", ...SETTLE_LINES, "53: }", "54: }");

const createRatePolicy = overdueLine => createFileWithLinesAt(PACKAGE_LINE, "3: public class RatePolicy {", "4: private final List<Payment> payments;", "143: boolean isOverdue() {", `144: ${overdueLine}`, "145: }", "146: }");

const LEDGER_TEST = createFileWithLinesAt(
  PACKAGE_LINE, "3: class LoanLedgerTest {", "31: @Test", "32: void shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded() {", "33: Loan loan = aLoanOf(\"2026-03-01\", 125_000);", "34: ledger.settle(loan);", "35: verify(ledger).mark(any());", "36: }", "37: }",
);

const THE_BASE = { "README.md": ["lending"] };

const THE_CHANGE = { [LEDGER_FILE]: LEDGER_WITH_THE_LINES_OF_SETTLE, [RATE_FILE]: createRatePolicy("return payments.isEmpty();") };

const THE_CHANGE_WITH_THE_RULE_IN_2_PLACES = {
  change: {
    [LEDGER_FILE]: LEDGER_WITH_THE_LINES_OF_SETTLE.map(line => line.replace("payments.isEmpty()", "payments.size() == 0")),
    [RATE_FILE]: createRatePolicy("return payments.size() == 0;"),
  },
};

const VARIABLE_JUDGE = "judge-simplicity-variable";
const METHOD_JUDGE = "judge-simplicity-method";
const MODULE_JUDGE = "judge-simplicity-module";
const DECISION_JUDGE = "judge-simplicity-decision";
const PREVENTION_JUDGE = "judge-correctness-prevention";
const TEST_METHOD_JUDGE = "judge-correctness-simplicity-test-method";

const THE_OVERDUE_VALUE = [VARIABLE_JUDGE, "overdue in LoanLedger#settle"];
const THE_SETTLE_METHOD = [METHOD_JUDGE, "LoanLedger#settle"];
const THE_DECISION_OF_SETTLE = [DECISION_JUDGE, "LoanLedger#settle"];
const THE_OVERDUE_ANSWER = [PREVENTION_JUDGE, "RatePolicy#isOverdue"];

const namedLines = (file, ...lines) => ({ file, lines });

// Asks only the judges that the findings name, so a script of another judge adds no finding of its own.
const planTheJudgesOf = (findings, { base = THE_BASE, change = THE_CHANGE } = {}) => planTheReviewOfAChange(base, change, { judges: [...new Set(findings.map(({ about: [judgeType] }) => judgeType))] });

const rendered = ({ findings, planned = planTheJudgesOf(findings), ...answers }) => answerTheReview(planned, {
  findings: findings.map(({ about, ...finding }) => ({ ...finding, judgeCallId: planned.findJudgeCall(...about).id })),
  ...answers,
});

const overdueFinding = {
  about: THE_OVERDUE_VALUE, check: "S2", confidence: "high", evidence: [namedLines(LEDGER_FILE, 51)],
  summary: "The name states that the loan is overdue while the value holds whether any payment was recorded.",
  prediction: "the loan is overdue", found: "whether the payment list is empty",
};

const settleNameFinding = { ...overdueFinding, about: THE_SETTLE_METHOD };

const unnamedPartFinding = {
  about: THE_SETTLE_METHOD, check: "S5", confidence: "high", evidence: [namedLines(LEDGER_FILE, 52)],
  summary: "The settlement step names no part for the overdue rule it carries.",
};

const ownerFinding = {
  about: THE_DECISION_OF_SETTLE, check: "S1", confidence: "high", evidence: [namedLines(LEDGER_FILE, 51)],
  summary: "Whether a loan is overdue is decided in 2 places and the 2 disagree.",
  places: [{ file: RATE_FILE, lines: [144], sameDecision: true }], fact: "whether a loan is overdue",
};

const hiddenDependencyFinding = {
  about: THE_OVERDUE_ANSWER, check: "CP5", confidence: "high", evidence: [namedLines(RATE_FILE, 144)],
  summary: "The overdue answer reads a payment list the signature never names.",
};

const THE_CHANGE_THAT_READS_THE_CLOCK = { change: { ...THE_CHANGE, [RATE_FILE]: createRatePolicy("return payments.isEmpty() && dueOn.isBefore(LocalDate.now());") } };

const THE_CHANGE_WITH_EVERY_FINDING = { change: { ...THE_CHANGE_WITH_THE_RULE_IN_2_PLACES.change, [RATE_FILE]: createRatePolicy("return payments.size() == 0 && dueOn.isBefore(LocalDate.now());") } };

const reviewTheOwnerFinding = ({ finding = ownerFinding, ...answers } = {}) => rendered({ findings: [finding], planned: planTheJudgesOf([finding], THE_CHANGE_WITH_THE_RULE_IN_2_PLACES), ...answers });

const listHeads = review => review.match(/^\d+\. .*$/gm) ?? [];

const TWO_CHECKS_OF_SETTLE = [settleNameFinding, unnamedPartFinding];

const createVerdict = (check, verdict) => ({ shownName: "LoanLedger#settle", check, ...verdict });

test("should write one review item per abstraction when two checks find something on the same abstraction", async () => {
  // when
  const out = await rendered({ findings: TWO_CHECKS_OF_SETTLE });

  // then
  assert.equal(out.counts.items, 1);
  assert.equal(out.counts.kept, 2);
  assert.equal(listHeads(out.review).length, 1);
  assert.equal(out.sarifResults.length, 2);
});

test("should print the lead line of each check and then the possible fix of each check when two checks find something on the same abstraction", async () => {
  // when
  const out = await rendered({ findings: TWO_CHECKS_OF_SETTLE });

  // then
  assert.ok(formatEveryItem(out.groups).endsWith([
    "1. [G1] Method `settle` in `LoanLedger`",
    "   - Prediction Failure: The name states that the loan is overdue while the value holds whether any payment was recorded.",
    "   - Unnamed Part Failure: The settlement step names no part for the overdue rule it carries.",
    "   - Directions:",
    `     - Prediction Failure: ${BOOK_FIXES.S2}`,
    `     - Unnamed Part Failure: ${BOOK_FIXES.S5}`,
    "",
  ].join("\n")));
});

test("should print the book's fix of the check and never the fix a judge of an older version wrote", async () => {
  // when
  const out = await rendered({ findings: [{ ...overdueFinding, direction: "rename the value for what it holds" }] });

  // then
  assert.ok(out.review.split("\n").includes(`   - Direction: ${BOOK_FIXES.S2}`));
  assert.doesNotMatch(out.review, /Rename the value for what it holds/);
  assert.ok(out.evidence.split("\n").includes(`Direction: ${BOOK_FIXES.S2}`));
  assert.equal(out.sarifResults[0].properties.direction, BOOK_FIXES.S2);
  assert.equal(out.sarif.runs[0].tool.driver.rules.find(rule => rule.id === "S2").help.text, BOOK_FIXES.S2);
});

// A stage refuses a check that its judge was not asked, so only a stored answer can name one.
const renderedUnderTheStoredCheck = async check => {
  const { runFolder } = await rendered({ findings: [overdueFinding] });
  const answerFolder = path.join(runFolder, "answers");
  for (const name of fs.readdirSync(answerFolder).filter(name => name.endsWith(".json"))) {
    const saved = JSON.parse(fs.readFileSync(path.join(answerFolder, name), "utf8"));
    const findings = saved.answer.findings?.map(finding => ({ ...finding, check }));
    if (findings?.length > 0) fs.writeFileSync(path.join(answerFolder, name), JSON.stringify({ ...saved, answer: { ...saved.answer, findings } }));
  }
  return writeTheReports(runFolder);
};

for (const [words, check] of [["returns the check with its name", "S2 Prediction Failure"], ["returns the id alone", "S2"]]) {
  test(`should read the check id alone and count the check as answered when a judge ${words}`, async () => {
    // when
    const out = await renderedUnderTheStoredCheck(check);

    // then
    assert.match(out.banner, /2 check\(s\), 1 finished with a finding, 1 finished with no finding/);
    assert.deepEqual(out.findings.map(({ checkId }) => checkId), ["S2"]);
    assert.match(out.review, /^   - Prediction Failure: The name states/m);
    assert.doesNotMatch(out.review, /S2 Prediction Failure/);
  });
}

test("should lower every check of an item of two checks when the verifier lowers both", async () => {
  // given
  const lowered = { decision: "lower", confidence: "moderate", whatWouldConfirm: "whether a loan with no payment is overdue on its first day" };

  // when
  const out = await rendered({ findings: TWO_CHECKS_OF_SETTLE, verdicts: [createVerdict("S2", lowered), createVerdict("S5", lowered)] });

  // then
  assert.ok(out.review.includes([
    "1. Method `settle` in `LoanLedger`",
    "   - Prediction Failure: The name states that the loan is overdue while the value holds whether any payment was recorded.",
    "   - Unnamed Part Failure: The settlement step names no part for the overdue rule it carries.",
    "   - Directions:",
    `     - Prediction Failure: ${BOOK_FIXES.S2}`,
    `     - Unnamed Part Failure: ${BOOK_FIXES.S5}`,
    "   - Confidence:",
    "     - Prediction Failure: Moderate. To confirm: whether a loan with no payment is overdue on its first day.",
    "     - Unnamed Part Failure: Moderate. To confirm: whether a loan with no payment is overdue on its first day.",
  ].join("\n")));
  assert.equal(out.sarifResults.length, 2);
});

test("should print High for the kept check and the lowered text for the other when the verifier keeps one check and lowers the other", async () => {
  // given
  const verdicts = [createVerdict("S2", { decision: "keep" }), createVerdict("S5", { decision: "lower", confidence: "low", whatWouldConfirm: "whether the overdue rule is used anywhere else" })];

  // when
  const out = await rendered({ findings: TWO_CHECKS_OF_SETTLE, verdicts });

  // then
  assert.ok(out.review.includes([
    "   - Confidence:",
    "     - Prediction Failure: High",
    "     - Unnamed Part Failure: Low. To confirm: whether the overdue rule is used anywhere else.",
  ].join("\n")));
  assert.equal(out.counts.kept, 2);
  assert.deepEqual(out.sarifResults.map(result => [result.ruleId, result.properties.confidence]), [["S2", "high"], ["S5", "low"]]);
});

test("should keep the item led by the other check when the verifier rejects the lead check", async () => {
  // given
  const verdicts = [createVerdict("S2", { decision: "reject", fact: "line 51 reads the payment list, and the name says so" }), createVerdict("S5", { decision: "keep" })];

  // when
  const out = await rendered({ findings: TWO_CHECKS_OF_SETTLE, verdicts });

  // then
  assert.ok(out.review.includes([
    "1. Method `settle` in `LoanLedger`",
    "   - Unnamed Part Failure: The settlement step names no part for the overdue rule it carries.",
    `   - Direction: ${BOOK_FIXES.S5}`,
  ].join("\n")));
  assert.doesNotMatch(out.review, /Prediction Failure/);
  assert.equal(out.counts.items, 1);
  assert.equal(out.counts.rejected, 1);
  assert.deepEqual(out.sarifResults.map(result => result.ruleId), ["S5"]);
  assert.match(out.evidence, /## Rejected\n\n1\. Method `settle` in `LoanLedger`\n   - Check: Prediction Failure\n   - Refutation: [^\n]+\n   - Rejection reason: Line 51 reads the payment list/);
});

test("should drop the item when the verifier rejects both of its checks", async () => {
  // given
  const verdicts = [
    createVerdict("S2", { decision: "reject", fact: "line 51 reads the payment list, and the name says so" }),
    createVerdict("S5", { decision: "reject", fact: "line 52 is the whole overdue rule and needs no part of its own" }),
  ];

  // when
  const out = await rendered({ findings: TWO_CHECKS_OF_SETTLE, verdicts });

  // then
  assert.equal(out.counts.items, 0);
  assert.equal(out.counts.kept, 0);
  assert.equal(out.counts.rejected, 2);
  assert.equal(out.sarifResults.length, 0);
  assert.doesNotMatch(out.review, /^\d+\. /m);
});

test("should count only the check with no verdict as not verified when the verifier ruled on the other check alone", async () => {
  // when
  const out = await rendered({ findings: TWO_CHECKS_OF_SETTLE, verdicts: [createVerdict("S2", { decision: "keep" })], rulesOnTheRest: false });

  // then
  assert.equal(out.counts.notVerified, 1);
  assert.equal(out.counts.kept, 2);
  assert.match(out.evidence, /## Not verified\n\n- `[^`]+`, S5: the refuter refuted it and no verifier call answered/);
});

test("should count a verdict on a finding that the run does not hold and keep every finding", async () => {
  // given
  const verdicts = [{ possibleFinding: 7, decision: "reject", fact: "line 51 reads nothing hidden" }, { possibleFinding: 9, decision: "keep" }];

  // when
  const out = await rendered({ findings: TWO_CHECKS_OF_SETTLE, verdicts });

  // then
  assert.equal(out.counts.unmatchedVerdicts, 2);
  assert.equal(out.counts.kept, 2);
});

test("should drop the finding whose named line is not in the code and keep the one the code holds", async () => {
  // given
  const invented = { ...unnamedPartFinding, evidence: [namedLines(LEDGER_FILE, 900)], summary: "The settlement step hides a rule at a line nobody wrote." };

  // when
  const out = await rendered({ findings: [settleNameFinding, invented] });

  // then
  assert.match(out.banner, /, 1 dropped by the line check/);
  assert.equal(out.findings.length, 1);
  assert.equal(out.sarifResults.length, 1);
  assert.doesNotMatch(out.review, /a line nobody wrote/);
  assert.match(out.evidence, /## Dropped\n\n- `lending[^\n]*:900`, S5: no line it names is in the code/);
});

test("should keep a finding whose second named line is not in the code and name that line", async () => {
  // when
  const out = await rendered({ findings: [{ ...overdueFinding, evidence: [namedLines(LEDGER_FILE, 51, 77)] }] });

  // then
  assert.match(out.banner, /, 0 dropped by the line check/);
  assert.equal(out.counts.items, 1);
  assert.match(out.evidence, /Line not in the code at `lending[^\n]*:77`/);
});

test("should show the verifier each item with its id, its checks, the lines around a quoted line and the rules of its judge alone", async () => {
  // when
  const findings = [overdueFinding, ownerFinding];
  const out = await rendered({ findings, planned: planTheJudgesOf(findings, THE_CHANGE_WITH_THE_RULE_IN_2_PLACES), refutes: () => true });

  // then
  const items = formatEveryItem(out.groups);
  assert.match(items, /^2\. \[G2\] Variable `overdue` in `LoanLedger#settle`\n   - Prediction Failure: The name states/m);
  assert.ok(items.split("\n").includes(`   - Direction: ${BOOK_FIXES.S2}`));
  assert.match(items, /^1\. \[G1\] Method `settle` in `LoanLedger`\n   - Incomplete Mental Model: Whether a loan/m);
  assert.doesNotMatch(items, /^\d+\. \[G\d+\][^\n]*\.java/m);
  const [ownerFile, overdueFile] = out.listFilesOf("verifier");
  assert.ok(ownerFile.includes("Repository root: "), ownerFile);
  assert.match(ownerFile, /^Item: G1 · `LoanLedger#settle`\nChecks: S1\nTo consider: none\nJudge type: judge-simplicity-decision\n/);
  assert.match(ownerFile, /\n {2}49: void settle\(Loan loan\) \{\n/);
  assert.match(ownerFile, /\n> 51: boolean overdue = payments\.size\(\) == 0;\n/);
  assert.match(overdueFile, /^Item: G2 · `overdue in LoanLedger#settle`\nChecks: S2\nTo consider: none\nJudge type: judge-simplicity-variable\n/);
  assert.ok(ownerFile.includes("Rules: judge-simplicity-decision\n\n## Ownership rules") && !ownerFile.includes("Rules: judge-simplicity-variable"));
  assert.ok(overdueFile.includes("Rules: judge-simplicity-variable\n\n## Naming rules") && !overdueFile.includes("Rules: judge-simplicity-decision"));
});

const rejectTheOverdueName = fields => [{ shownName: "overdue in LoanLedger#settle", check: "S2", decision: "reject", ...fields }];

test("should drop the item the verifier rejected and name the fact in the reasoning file", async () => {
  // when
  const out = await rendered({ findings: [overdueFinding], verdicts: rejectTheOverdueName({ fact: "line 51 reads the payment list, and the name says so" }) });

  // then
  assert.equal(out.counts.kept, 0);
  assert.equal(out.counts.rejected, 1);
  assert.equal(out.sarifResults.length, 0);
  assert.match(out.evidence, /## Rejected\n\n1\. Variable `overdue` in `LoanLedger#settle`\n   - Check: Prediction Failure\n   - Refutation: [^\n]+\n   - Rejection reason: Line 51 reads the payment list, and the name says so\.\n/);
});

test("should keep the item when the verifier rejects it with no fact", async () => {
  // when
  const out = await rendered({ findings: [overdueFinding], verdicts: rejectTheOverdueName({}) });

  // then
  assert.equal(out.counts.kept, 1);
  assert.equal(out.counts.rejected, 0);
  assert.match(out.review, /^1\. Variable `overdue`/m);
});

test("should lower the confidence and print the level with what would confirm it when the verifier lowers an item", async () => {
  // given
  const verdicts = [createVerdict("S1", { decision: "lower", confidence: "moderate", whatWouldConfirm: "that no caller depends on the 2 answers differing" })];

  // when
  const out = await reviewTheOwnerFinding({ verdicts });

  // then
  assert.equal(out.sarifResults[0].properties.confidence, "moderate");
  assert.equal(out.sarifResults[0].rank, 0.6);
  assert.match(out.review, /^   - Confidence: Moderate\. To confirm: that no caller depends on the 2 answers differing\.$/m);
  assert.match(out.evidence, /Confidence: moderate, lowered by the verifier from high/);
});

test("should keep a finding under the check that it names when its judge was not asked that check", async () => {
  // when
  const out = await renderedUnderTheStoredCheck("Overdue naming");

  // then
  assert.equal(out.counts.kept, 1);
  assert.deepEqual(out.findings.map(({ checkId }) => checkId), ["Overdue naming"]);
  assert.match(out.banner, /, 0 finished with a finding, .*, 0 dropped by the line check · run folder:/);
});

test("should let an item stand as its judge wrote it when no verdict came back for it", async () => {
  // when
  const out = await rendered({ findings: [overdueFinding], refutes: () => true, rulesOnTheRest: false });

  // then
  assert.equal(out.counts.kept, 1);
  assert.equal(out.counts.notVerified, 1);
  assert.match(out.evidence, /## Not verified\n\n- `lending[^\n]*:51`, S2: the refuter refuted it and no verifier call answered/);
});

test("should report the check the screen closed as finished with no finding by the screen and never in the reader's file", async () => {
  // given
  const findings = [{ ...hiddenDependencyFinding, check: "CP3" }];

  // when
  const out = await rendered({ findings, screenAnswer: { signalsFailureAsValueOrError: false } });

  // then
  assert.match(out.evidence.split("## No finding, by the screen\n\n")[1], /^(?:- [^\n]*\n)*- RatePolicy#isOverdue, CP4: the screen answered signalsFailureAsValueOrError false/);
  assert.equal(out.counts.kept, 1);
  assert.doesNotMatch(out.review, /signalsFailureAsValueOrError/);
});

test("should name the second place as a related location when the finding names one", async () => {
  // when
  const out = await reviewTheOwnerFinding();

  // then
  const [result] = out.sarifResults;
  assert.equal(result.properties.also_abstraction, "RatePolicy#isOverdue");
  assert.equal(result.relatedLocations[0].physicalLocation.artifactLocation.uri, RATE_FILE);
  assert.equal(result.relatedLocations[0].physicalLocation.region.startLine, 144);
  assert.match(out.review, /^   - Also in `RatePolicy#isOverdue`\.$/m);
});

test("should head the items with their track and the kind of code and number them on through when more than eight are rendered", async () => {
  // given
  const numbers = Array.from({ length: 10 }, (_, index) => index + 1);
  const change = { ...THE_CHANGE, [LEDGER_FILE]: createLedger(numbers.map(number => `${50 + number}: int value${number} = loan.readAmount(${number});`)) };
  const findings = numbers.map(number => ({ ...overdueFinding, about: [VARIABLE_JUDGE, `value${number} in LoanLedger#settle`], evidence: [namedLines(LEDGER_FILE, 50 + number)], summary: `The name of value${number} states a fact the code does not hold.` }));

  // when
  const out = await rendered({ findings, planned: planTheJudgesOf(findings, { change }) });

  // then
  assert.equal(out.counts.items, 10);
  assert.deepEqual(out.review.split("\n").filter(line => line.startsWith("## ") || line.startsWith("### ")), ["## Simplicity", "### Production code", "## Limits"]);
  assert.match(out.review, /^1\. Variable `value1` in `LoanLedger#settle`$/m);
  assert.match(out.review, /^10\. Variable `value10` in `LoanLedger#settle`$/m);
});

test("should order the reader's findings by track, then by check, then by scale", async () => {
  // given
  const findings = [hiddenDependencyFinding, overdueFinding, ownerFinding];

  // when
  const out = await rendered({ findings, planned: planTheJudgesOf(findings, THE_CHANGE_WITH_EVERY_FINDING) });

  // then
  assert.deepEqual(listHeads(out.review), ["1. Method `settle` in `LoanLedger`", "2. Variable `overdue` in `LoanLedger#settle`", "3. Method `isOverdue` in `RatePolicy`"]);
});

test("should hold the banner, the verdict, the list and the limits and nothing else in the reader's file", async () => {
  // when
  const out = await reviewTheOwnerFinding();

  // then
  const lines = out.review.split("\n");
  assert.deepEqual(lines.filter(line => line.startsWith("## ")), ["## Simplicity", "## Limits"]);
  assert.deepEqual(lines.filter(line => line.startsWith("### ")), ["### Production code"]);
  assert.equal(lines[0], out.banner);
  assert.match(lines.find(line => line.startsWith("The change ")), /^The change created .*, in 2 files\.$/);
  assert.match(out.review, /^1\. Method `settle` in `LoanLedger`\n   - Incomplete Mental Model: Whether a loan is overdue is decided in 2 places/m);
  assert.doesNotMatch(out.review, /Not run|Not checked|Nothing was found under|\[object Object\]/);
});

test("should print a quoted line as text a person reads", async () => {
  // when
  const out = await rendered({ findings: [overdueFinding] });

  // then
  assert.doesNotMatch(out.evidence, /\[object Object\]/);
  assert.doesNotMatch(out.review, /\[object Object\]/);
  assert.match(out.evidence, /> lending[^\n]*LoanLedger\.java:51: boolean overdue = payments\.isEmpty\(\);/);
});

const planThePatch = options => planTheReviewOfAPatch(scratchChange(THE_BASE, { ...THE_CHANGE, [LEDGER_TEST_FILE]: LEDGER_TEST }).diff, { repository: scratchChange(THE_BASE, { "notes.md": ["the tree before the change"] }).repository, ...options });

test("should name patch mode in the banner when the change came as a patch the tree does not hold", async () => {
  // when
  const out = await answerTheReview(planThePatch({ judges: [VARIABLE_JUDGE] }));

  // then
  assert.match(out.banner, /^\*\*Run\*\* · patch mode, 3 path\(s\) of the change are not in the tree/);
  assert.match(out.review, /Nothing was found\./);
});

test("should print one line per operation answer when a judge writes the members as a list", async () => {
  // given
  const belongingAnswers = ["the due amount is read, which belongs to settling", "the ledger is marked, which is a detail of recording the mark"];

  // when
  const out = await rendered({ findings: [{ ...unnamedPartFinding, belongingAnswers }] });

  // then
  assert.match(out.evidence, /Belonging answers:\n- the due amount is read, which belongs to settling\n- the ledger is marked, which is a detail of recording the mark/);
  assert.match(out.review, /^\d+\. Method `settle` in `LoanLedger`$/m);
  assert.deepEqual(out.findings[0].belongingAnswers, belongingAnswers);
});

const listingFinding = evidence => ({
  about: [MODULE_JUDGE, THE_FOLDER], check: "S5", confidence: "high", evidence: [evidence],
  belongingAnswers: ["RatePolicy.java decides a rate, which the folder name does not cover"],
  summary: "The lending folder holds a rate policy its name does not cover.",
});

test("should keep a module finding whose evidence names a listing entry that carries no line", async () => {
  // when
  const out = await rendered({ findings: [listingFinding({ file: RATE_FILE })] });

  // then
  assert.match(out.banner, /, 0 dropped by the line check/);
  assert.equal(out.counts.kept, 1);
  assert.deepEqual(out.findings[0].citedLines.map(({ text }) => text), [RATE_FILE]);
  assert.ok(out.evidence.includes(`**\`${THE_FOLDER}\`**`));
  assert.ok(out.evidence.includes(RATE_FILE));
});

const readLineNumberInTheText = (text, isTheLine) => text.split("\n").findIndex(isTheLine) + 1;

test("should keep a module finding whose evidence names a listing entry by its line in the code under review", async () => {
  // given
  const planned = planTheReviewOfAChange(THE_BASE, THE_CHANGE, { judges: [MODULE_JUDGE] });
  const rateFileLine = readLineNumberInTheText(planned.findJudgeCall(MODULE_JUDGE, THE_FOLDER).text, line => line.endsWith("RatePolicy.java"));

  // when
  const out = await rendered({ findings: [listingFinding(namedLines(THE_FOLDER, rateFileLine))], planned });

  // then
  assert.ok(rateFileLine > 0);
  assert.match(out.banner, /, 0 dropped by the line check/);
  assert.equal(out.findings.length, 1);
  assert.deepEqual(out.findings[0].citedLines.map(({ text }) => text), [RATE_FILE]);
});

test("should print every place the decision judge answered with the rule it decides", async () => {
  // given
  const places = [{ file: RATE_FILE, lines: [144], sameDecision: true }, { file: LEDGER_FILE, lines: [52], sameDecision: false }];

  // when
  const out = await reviewTheOwnerFinding({ finding: { ...ownerFinding, places, failure: "incomplete mental model" } });

  // then
  assert.ok(out.evidence.includes(`Places:\n- ${RATE_FILE}:144: the same decision\n- ${LEDGER_FILE}:52: a different decision`), out.evidence);
  assert.ok(out.evidence.split("\n").includes("S1 Incomplete Mental Model"));
  assert.equal(out.sarifResults[0].properties.failure, "incomplete mental model");
  assert.equal("decision" in out.sarifResults[0].properties, false);
});

const reviewTheHiddenDependency = fields => {
  const findings = [{ ...hiddenDependencyFinding, ...fields }];
  return rendered({ findings, planned: planTheJudgesOf(findings, THE_CHANGE_THAT_READS_THE_CLOCK) });
};

test("should write the prevention decision under its own key and no cognitive failure when the prevention judge names the decision", async () => {
  // when
  const { sarifResults } = await reviewTheHiddenDependency({ decision: "Remove Hidden Dependencies" });

  // then
  assert.equal(sarifResults[0].properties.decision, "Remove Hidden Dependencies");
  assert.equal("failure" in sarifResults[0].properties, false);
});

test("should write neither the cognitive failure nor the decision when the judge names neither", async () => {
  // when
  const { sarifResults } = await reviewTheHiddenDependency({});

  // then
  assert.deepEqual(["failure", "decision", "mechanism"].filter(key => key in sarifResults[0].properties), []);
});

test("should name the abstraction the script named when a judge writes a display name of its own", async () => {
  // when
  const out = await rendered({ findings: [{ ...overdueFinding, displayName: "local variable declaration at line 51" }] });

  // then
  assert.equal(out.groups[0].shownName, "overdue in LoanLedger#settle");
  const [{ properties, locations }] = out.sarifResults;
  assert.equal(properties.abstraction, "overdue in LoanLedger#settle");
  assert.equal(properties.scale, "VARIABLE");
  assert.equal(locations[0].physicalLocation.artifactLocation.uri, LEDGER_FILE);
  assert.match(out.review, /^1\. Variable `overdue` in `LoanLedger#settle`$/m);
  assert.doesNotMatch(out.review, /local variable declaration/);
  assert.doesNotMatch(out.evidence, /local variable declaration/);
});

const LOAN_EVENT_FILE = `${THE_FOLDER}/LoanEvent.java`;

const NOTICE_FILE = `${THE_FOLDER}/LoanEventNotices.java`;

const OVERDUE_MARKED = "LoanEvent.OverdueMarked";

const THE_EVENT_CHANGE = {
  base: { ...THE_BASE, [LOAN_EVENT_FILE]: createFileWithLinesAt(PACKAGE_LINE, "3: public interface LoanEvent {", "4: record OverdueMarked(String loanId) implements LoanEvent {", "5: }", "6: record Settled(String loanId) implements LoanEvent {", "7: }", "8: }") },
  change: { [NOTICE_FILE]: createFileWithLinesAt(PACKAGE_LINE, "10: import com.example.lending.LoanEvent.OverdueMarked;", "11: import com.example.lending.LoanEvent.Settled;", "13: public class LoanEventNotices {", "82: boolean holdsAnOverdueLoan(List<LoanEvent> events) {", "83: boolean overdueMarked = events.stream().anyMatch(OverdueMarked.class::isInstance);", "84: return overdueMarked;", "85: }", "86: }") },
};

const noticeFinding = {
  about: ["judge-simplicity-class", OVERDUE_MARKED], check: "S2", confidence: "high",
  summary: "The bare name reads as a past action while the type is one kind of loan event.",
  prediction: "something was marked overdue", found: "one kind of loan event",
};

test("should name a type read by its bare name as used bare in the method that reads it", async () => {
  // given
  const findings = [{ ...noticeFinding, evidence: [namedLines(NOTICE_FILE, 83)] }];

  // when
  const out = await rendered({ findings, planned: planTheJudgesOf(findings, THE_EVENT_CHANGE) });

  // then
  const usedBare = "LoanEvent.OverdueMarked used bare in LoanEventNotices#holdsAnOverdueLoan";
  assert.match(out.review, /^\d\. Class `LoanEvent\.OverdueMarked` used bare in `LoanEventNotices#holdsAnOverdueLoan`$/m);
  assert.match(out.evidence, /class `LoanEvent\.OverdueMarked` used bare in `LoanEventNotices#holdsAnOverdueLoan`/);
  assert.equal(out.sarifResults[0].locations[0].logicalLocations[0].fullyQualifiedName, usedBare);
  assert.equal(out.sarifResults[0].properties.abstraction, usedBare);
});

test("should name the method that reads a type by its bare name when the repository holds no file of the outer type", async () => {
  // given
  const findings = [{ ...noticeFinding, evidence: [namedLines(NOTICE_FILE, 83)] }];

  // when
  const out = await rendered({ findings, planned: planTheJudgesOf(findings, { ...THE_EVENT_CHANGE, base: THE_BASE }) });

  // then
  assert.match(out.review, /^\d\. Class `LoanEvent\.OverdueMarked` used bare in `LoanEventNotices#holdsAnOverdueLoan`$/m);
});

const createReadingLines = planned => {
  const { text } = planned.findJudgeCall(...THE_SETTLE_METHOD);
  return [51, 52].map(line => readLineNumberInTheText(text, readLine => readLine.startsWith(`${line}: `)));
};

const planTheSettleMethod = () => planTheReviewOfAChange(THE_BASE, THE_CHANGE, { judges: [METHOD_JUDGE] });

const listCitedLines = ({ findings }) => findings.flatMap(({ citedLines }) => citedLines.map(({ file, line }) => [file, line]));

test("should name the line of the file when a judge cites the line number its own reading carries, and count every repaired line in the banner", async () => {
  // given
  const planned = planTheSettleMethod();

  // when
  const out = await rendered({ findings: [{ ...settleNameFinding, evidence: [namedLines(LEDGER_FILE, ...createReadingLines(planned))] }], planned });

  // then
  assert.deepEqual(listCitedLines(out), [[LEDGER_FILE, 51], [LEDGER_FILE, 52]]);
  assert.deepEqual([out.findings[0].file, out.findings[0].line], [LEDGER_FILE, 51]);
  assert.match(out.banner, /0 dropped by the line check, 2 repaired from the numbering of the code under review · run folder:/);
});

test("should leave the line untouched when the number the judge cites is a line number of the file itself", async () => {
  // when
  const out = await rendered({ findings: [settleNameFinding] });

  // then
  assert.doesNotMatch(out.banner, /repaired/);
  assert.deepEqual(listCitedLines(out), [[LEDGER_FILE, 51]]);
  assert.equal(out.findings[0].citedLines[0].text, "boolean overdue = payments.isEmpty();");
});

test("should drop the finding when the number the judge cites is neither a line of the file nor a line of the reading", async () => {
  // when
  const out = await rendered({ findings: [{ ...settleNameFinding, evidence: [namedLines(LEDGER_FILE, 400)] }] });

  // then
  assert.match(out.banner, /, 1 dropped by the line check/);
  assert.doesNotMatch(out.banner, /repaired/);
  assert.match(out.evidence, /:400`, S2: no line it names is in the code/);
});

test("should name the file of the code under review when a judge names the reading itself as the file", async () => {
  // given
  const planned = planTheSettleMethod();
  const readingFile = `${planned.runFolder}/given-files/the-reading-of-the-judge.md`;

  // when
  const out = await rendered({ findings: [{ ...settleNameFinding, evidence: [namedLines(readingFile, ...createReadingLines(planned))] }], planned });

  // then
  assert.match(out.banner, /, 0 dropped by the line check/);
  assert.deepEqual(listCitedLines(out), [[LEDGER_FILE, 51], [LEDGER_FILE, 52]]);
});

test("should print the test behavior of a test method under Correctness · Detection and test code with its lead word", async () => {
  // given
  const behavior = {
    about: [TEST_METHOD_JUDGE, "LoanLedgerTest#shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded"], check: "CD2", confidence: "high", evidence: [namedLines(LEDGER_TEST_FILE, 35)],
    summary: "The test asserts only that the ledger was called with any loan and never that the loan is marked overdue.",
  };

  // when
  const out = await rendered({ findings: [behavior], planned: planTheJudgesOf([behavior], { change: { ...THE_CHANGE, [LEDGER_TEST_FILE]: LEDGER_TEST } }) });

  // then
  assert.ok(out.review.includes("## Correctness · Detection\n\n### Test code\n\n1. Method `shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded` in `LoanLedgerTest`"));
  assert.ok(out.review.includes("   - Test Behavior: The test asserts only that the ledger was called with any loan and never that the loan is marked overdue."));
  assert.ok(out.review.includes(`   - Direction: ${BOOK_FIXES.CD2}`));
  assert.ok(out.evidence.split("\n").includes("CD2 Test Behavior"));
  assert.equal(out.sarifResults[0].ruleId, "CD2");
});

const OVERDUE_RULE_FILE = `${THE_FOLDER}/OverdueRule.java`;

const OVERDUE_RULE_SOURCE = [
  "package com.example.lending;",
  "",
  "public final class OverdueRule {",
  "",
  "    private OverdueRule() {",
  "    }",
  "",
  "    public static boolean holdsNoPayment(List<Payment> payments) {",
  "        return payments.isEmpty();",
  "    }",
  "}",
];

const A_FILE_OF_ANOTHER_RULE = `${THE_FOLDER}/OpeningHours.java`;

const THE_OWNER_CHANGE = {
  base: { ...THE_BASE, [OVERDUE_RULE_FILE]: OVERDUE_RULE_SOURCE, [A_FILE_OF_ANOTHER_RULE]: OVERDUE_RULE_SOURCE.map(line => line.replace("OverdueRule", "OpeningHours").replace("holdsNoPayment(List<Payment> payments)", "closesAt(int hour)").replace("payments.isEmpty()", "hour > 18")) },
  change: { [LEDGER_FILE]: LEDGER_WITH_THE_LINES_OF_SETTLE.map(line => line.replace("settle", "settleLoanHoldingNoPayment")) },
};

const THE_SETTLE_METHOD_NAMED_FOR_THE_RULE = "LoanLedger#settleLoanHoldingNoPayment";

const ownerOutsideTheSlice = (file, ...lines) => ({
  about: [DECISION_JUDGE, THE_SETTLE_METHOD_NAMED_FOR_THE_RULE], check: "S1", confidence: "high",
  places: [{ file, lines, sameDecision: true }], fact: "whether a loan has no payment", failure: "incomplete mental model",
  evidence: [namedLines(LEDGER_FILE, 51), namedLines(file, ...lines)],
  summary: "Whether a loan has no payment is decided inline here and again in OverdueRule.",
});

const reviewTheOwner = finding => rendered({ findings: [finding], planned: planTheJudgesOf([finding], THE_OWNER_CHANGE) });

const reviewTheOwnerInAPatch = (finding, base, change, diffArguments) => rendered({ findings: [finding], planned: planTheReviewOfAPatch(scratchChange(base, change, diffArguments).diff, { judges: [DECISION_JUDGE] }) });

const WITH_THE_CHANGED_LINES_ALONE = ["-U0"];

const listQuotedLinesOf = (out, file) => out.findItem(THE_SETTLE_METHOD_NAMED_FOR_THE_RULE).quotedLines.filter(quoted => quoted.file === file);

test("should quote the body of an owner the decision judge opened in the repository when only its signature was listed", async () => {
  // when
  const out = await reviewTheOwner(ownerOutsideTheSlice(OVERDUE_RULE_FILE, 8, 9));

  // then
  const quoted = listQuotedLinesOf(out, OVERDUE_RULE_FILE);
  assert.deepEqual(quoted.map(({ line, text }) => [line, text]), [
    [8, "public static boolean holdsNoPayment(List<Payment> payments) {"],
    [9, "return payments.isEmpty();"],
  ]);
  assert.deepEqual(quoted[1].context.map(({ line }) => line), [6, 8, 9, 10, 11]);
  assert.doesNotMatch(out.banner, /not in the code/);
});

test("should count a line the decision judge names past the end of a listed file as not in the code", async () => {
  // when
  const out = await reviewTheOwner(ownerOutsideTheSlice(OVERDUE_RULE_FILE, 8, 400));

  // then
  assert.deepEqual(listQuotedLinesOf(out, OVERDUE_RULE_FILE).map(({ line }) => line), [8]);
  assert.match(out.banner, /0 dropped by the line check, 1 named line\(s\) not in the code · run folder:/);
});

test("should never quote a repository file the place list of the judge call did not name", async () => {
  // when
  const out = await reviewTheOwner(ownerOutsideTheSlice(A_FILE_OF_ANOTHER_RULE, 8, 9));

  // then
  assert.deepEqual(out.findItem(THE_SETTLE_METHOD_NAMED_FOR_THE_RULE).quotedLines.map(({ file }) => file), [LEDGER_FILE]);
  assert.match(out.banner, /, 2 named line\(s\) not in the code/);
});

test("should quote only the listed line of a place when the change came as a patch", async () => {
  // given
  const base = { ...THE_BASE, [OVERDUE_RULE_FILE]: OVERDUE_RULE_SOURCE.map(line => line.replace("public static", "static")) };
  const changeOfTheSignature = { ...THE_OWNER_CHANGE.change, [OVERDUE_RULE_FILE]: OVERDUE_RULE_SOURCE };

  // when
  const out = await reviewTheOwnerInAPatch(ownerOutsideTheSlice(OVERDUE_RULE_FILE, 8, 9), base, changeOfTheSignature, WITH_THE_CHANGED_LINES_ALONE);

  // then
  assert.deepEqual(listQuotedLinesOf(out, OVERDUE_RULE_FILE).map(({ line }) => line), [8]);
  assert.match(out.banner, /, 1 named line\(s\) not in the code/);
});

test("should name a place the decision judge confirmed by the declaration of the code graph that holds it when its file sits outside the change", async () => {
  // when
  const out = await reviewTheOwner(ownerOutsideTheSlice(OVERDUE_RULE_FILE, 9));

  // then
  const [result] = out.sarifResults;
  assert.match(out.review, /^   - Also in `OverdueRule#holdsNoPayment`\.$/m);
  assert.equal(result.properties.also_abstraction, "OverdueRule#holdsNoPayment");
  assert.deepEqual(result.relatedLocations, [{ physicalLocation: { artifactLocation: { uri: OVERDUE_RULE_FILE }, region: { startLine: 9 } }, properties: { changeKind: "unchanged" } }]);
});

test("should name a place the decision judge confirmed by the declaration the patch holds when the change came as a patch", async () => {
  // when
  const out = await reviewTheOwnerInAPatch(ownerOutsideTheSlice(OVERDUE_RULE_FILE, 8), THE_BASE, { ...THE_OWNER_CHANGE.change, [OVERDUE_RULE_FILE]: OVERDUE_RULE_SOURCE });

  // then
  assert.match(out.review, /^   - Also in `OverdueRule#holdsNoPayment`\.$/m);
});

test("should name a confirmed place by its file and line when the change came as a patch that declares no holder of it", async () => {
  // given
  const createOwner = condition => createFileWithLinesAt(PACKAGE_LINE, "3: public final class OverdueRule {", "4: static boolean holdsNoPayment(Loan loan) {", `8: if (${condition}) return true;`, "11: return false;", "12: }", "13: }");
  const ledgerOfTheRule = { [LEDGER_FILE]: THE_OWNER_CHANGE.change[LEDGER_FILE].map(line => line.replace("payments.isEmpty()", "loan.payments() == 0")) };

  // when
  const out = await reviewTheOwnerInAPatch(ownerOutsideTheSlice(OVERDUE_RULE_FILE, 8), { ...THE_BASE, [OVERDUE_RULE_FILE]: createOwner("loan.isNew()") }, { ...ledgerOfTheRule, [OVERDUE_RULE_FILE]: createOwner("loan.payments() == 0") });

  // then
  assert.ok(out.review.includes(`Also in \`${OVERDUE_RULE_FILE}:8\`.`), out.review);
  assert.ok(!out.review.includes("OverdueRule#holdsNoPayment"));
});

test("should name each field of a field item on its own finding, by the field the judge named or by the line it quoted", async () => {
  // given
  const change = { [LEDGER_FILE]: createFileWithLinesAt(PACKAGE_LINE, "3: public class LoanLedger {", "50: private Money due;", "51: private boolean overdue;", "52: }") };
  const theFields = [VARIABLE_JUDGE, "LoanLedger#due, overdue"];
  const findings = [
    { ...overdueFinding, about: theFields, field: "due", evidence: [namedLines(LEDGER_FILE, 50)], summary: "The name states a date while the value holds an amount." },
    { ...overdueFinding, about: theFields },
  ];

  // when
  const out = await rendered({ findings, planned: planTheJudgesOf(findings, { change }) });

  // then
  assert.equal(out.counts.items, 2);
  assert.match(out.review, /^\d\. Variable `due` in `LoanLedger`$/m);
  assert.match(out.review, /^\d\. Variable `overdue` in `LoanLedger`$/m);
  assert.deepEqual(out.sarifResults.map(result => result.properties.abstraction).sort(), ["LoanLedger#due", "LoanLedger#overdue"]);
  assert.deepEqual(out.sarifResults.map(result => result.locations[0].physicalLocation.region.startLine).sort(), [50, 51]);
});
