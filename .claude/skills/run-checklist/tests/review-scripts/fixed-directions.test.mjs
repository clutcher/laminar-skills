import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readMaintainerSettings } from "../../scripts/settings/MaintainerSettings.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const { book } = readMaintainerSettings({ repositoryRoot: path.resolve(here, "../../../../..") });
const MANUSCRIPT = book.found ? book.manuscriptFolder : null;

const { DIRECTION_BY_CHECK_MAP, DIRECTION_BY_JUDGE_TYPE_MAP, DIRECTION_BY_DESIGN_RELATION_MAP, DIRECTION_BY_SCALE_MAP, PRINCIPLES } = await import(path.join(scripts, "checks/CheckWords.mjs"));
const { CHECKS_BY_ID_MAP } = await import(path.join(scripts, "checks/CheckCatalog.mjs"));
const { buildFixGroups } = await import(path.join(scripts, "review/merge/draft/FixGroup.mjs"));
const { buildDraftReport } = await import(path.join(scripts, "review/merge/draft/DraftReport.mjs"));
const { formatDirectionText } = await import(path.join(scripts, "review/render/sections/ItemText.mjs"));
const { BOOK_FIXES } = await import("./book-fixes.mjs");

// The ruled direction of an in or out operation, which names the core as the home of the rule, holds 19 words, the longest.
const MOST_WORDS_AFTER_THE_PRINCIPLE = 19;
const QUOTE_MARKS = /["\u201C\u201D\u2018\u2019`]/;

const TEST_METHOD_JUDGE = "judge-correctness-simplicity-test-method";
const DETECTION_CHECKS = ["CD2", "CD4", "CD5", "CD6", "CD7"];
const BOARDING_TEST = "harbour-ferry/src/test/java/com/example/ferry/boarding/BoardingGateTest.java";

const readManuscript = () => fs.readdirSync(MANUSCRIPT)
  .filter(file => file.endsWith(".md"))
  .map(file => fs.readFileSync(path.join(MANUSCRIPT, file), "utf8"));

const countInTheBook = (chapters, passage) => chapters.reduce((count, chapter) => count + chapter.split("\n").filter(line => line.includes(passage)).length, 0);

const listOverrides = (overridesBySituationMap, situationOf) => Object.entries(overridesBySituationMap)
  .flatMap(([situation, directions]) => Object.entries(directions).map(([check, direction]) => ({ key: `${situation} ${check}`, check, situation: situationOf(situation), direction })));

const listEveryDirection = () => [
  ...Object.entries(DIRECTION_BY_CHECK_MAP).map(([check, direction]) => ({ key: check, check, situation: {}, direction })),
  ...listOverrides(DIRECTION_BY_JUDGE_TYPE_MAP, judgeType => ({ judgeType })),
  ...listOverrides(DIRECTION_BY_DESIGN_RELATION_MAP,relation => ({ relation })),
  ...listOverrides(DIRECTION_BY_SCALE_MAP, scale => ({ scale })),
];

const testNameFindingOf = ({ judgeType, standsInFor }) => ({
  possibleFindingId: "R1|S2", check: "S2", track: "TEST_METHOD", judgeType, ...(standsInFor ? { standsInFor } : {}),
  summary: "shouldAdmit states no outcome in the should form", displayName: "BoardingGateTest#admitsValidTicket", line: 18, file: BOARDING_TEST, scale: "METHOD", confidence: "high",
  quotes: [{ file: BOARDING_TEST, line: 18, text: "void admitsValidTicket() {" }],
});

test("should find every passage of every fixed direction on a line of the book's manuscript", { skip: !MANUSCRIPT && book.reason }, () => {
  // given
  const chapters = readManuscript();

  // when
  const passagesNotInTheBook = listEveryDirection().flatMap(({ key, direction }) => direction.passages
    .filter(passage => countInTheBook(chapters, passage) === 0)
    .map(passage => `${key}: ${passage}`));

  // then
  assert.deepEqual(passagesNotInTheBook, []);
});

test("should print every fixed direction as 1 short line in the review's own words with no quote", () => {
  // given
  const printedLines = listEveryDirection().map(({ key, check, situation }) => ({ key, line: formatDirectionText(check, situation) }));

  // when
  const linesTooLongOrQuoted = printedLines.filter(({ line }) => {
    const afterThePrinciple = line.includes(": ") ? line.slice(line.indexOf(": ") + 2) : line;
    return !line || line.includes("\n") || QUOTE_MARKS.test(line) || afterThePrinciple.split(/\s+/).length > MOST_WORDS_AFTER_THE_PRINCIPLE;
  });

  // then
  assert.deepEqual(linesTooLongOrQuoted, []);
});

test("should give every check of the catalog a fixed direction of at least 1 book passage", () => {
  // given
  const checkIds = Object.keys(CHECKS_BY_ID_MAP);

  // when
  const checksWithNoDirection = checkIds.filter(check => !(DIRECTION_BY_CHECK_MAP[check] || { passages: [] }).passages.length);

  // then
  assert.deepEqual(checksWithNoDirection, []);
});

test("should name the move up before the move down, in the order of the book's passage, when the fix is of an unnamed part of a method or of a class", () => {
  // given
  const aboveBeforeBelow = "they belong elsewhere: above as a coordinator, or below as a detail";
  const unnamedPartDirections = [DIRECTION_BY_CHECK_MAP.S5, DIRECTION_BY_JUDGE_TYPE_MAP["judge-simplicity-class"].S5];

  // when
  const directionsWithTheMoveUpLater = unnamedPartDirections.filter(direction => !direction.passages.includes(aboveBeforeBelow)
    || !/^move [^,]* up to /.test(direction.text));

  // then
  assert.deepEqual(directionsWithTheMoveUpLater, []);
});

test("should lead every fix of a cognitive failure by 1 of the 2 principles and leave the fix of a test gap with no principle", () => {
  // given
  const principles = [PRINCIPLES.ENCAPSULATION, PRINCIPLES.SINGLE_LEVEL_OF_ABSTRACTION];

  // when
  const wrongLeads = Object.entries(DIRECTION_BY_CHECK_MAP).filter(([check, direction]) => DETECTION_CHECKS.includes(check)
    ? direction.principle !== PRINCIPLES.NONE
    : !principles.includes(direction.principle));

  // then
  assert.deepEqual(wrongLeads, []);
});

test("should print the book's fix of a test name when the script settles a test name in place of the test method judge", () => {
  // given
  const settledByTheScript = testNameFindingOf({ judgeType: "script", standsInFor: TEST_METHOD_JUDGE });

  // when
  const draft = buildDraftReport(buildFixGroups([settledByTheScript]));

  // then
  assert.ok(draft.split("\n").includes(`   - Direction: ${BOOK_FIXES.S2_OF_A_TEST_NAME}`));
});

test("should print the general fix of a prediction failure when the method judge names a test method", () => {
  // given
  const judgedByTheMethodJudge = testNameFindingOf({ judgeType: "judge-simplicity-method" });

  // when
  const draft = buildDraftReport(buildFixGroups([judgedByTheMethodJudge]));

  // then
  assert.ok(draft.split("\n").includes(`   - Direction: ${BOOK_FIXES.S2}`));
});

const DESK = "lending/src/main/java/com/example/lending/desk";
const LOAN_TERMS = "lending/src/main/java/com/example/lending/loans/LoanTerms.java";
const LOAN_TERMS_EDITOR = "lending/src/main/java/com/example/lending/loans/LoanTermsEditor.java";
const OVERDUE_MAPPER = "lending/src/main/java/com/example/lending/notices/out/mail/OverdueNoticeMapper.java";

const aFindingOf = fields => ({
  possibleFindingId: `${fields.codeUnderReviewId}|${fields.check}`, confidence: "high", line: 1, quotes: [], ...fields,
});

const printedDirectionOf = finding => buildDraftReport(buildFixGroups([finding])).split("\n").find(line => line.startsWith("   - Direction: "));

test("should print the fix of a folder when the module judge finds a file that belongs to another folder", () => {
  // given
  const lateFeeTableInTheDesk = aFindingOf({
    codeUnderReviewId: "U9", check: "S5", track: "SIMPLICITY", judgeType: "judge-simplicity-module", scale: "MODULE",
    summary: "The desk folder holds a late fee table that a sibling fees folder names", displayName: DESK, file: DESK,
  });

  // when
  const printed = printedDirectionOf(lateFeeTableInTheDesk);

  // then
  assert.equal(printed, `   - Direction: ${BOOK_FIXES.S5_OF_A_MODULE}`);
});

test("should print the fix of a class when the class judge finds members that belong to an unnamed part", () => {
  // given
  const reminderSendingInACalculator = aFindingOf({
    codeUnderReviewId: "U4", check: "S5", track: "SIMPLICITY", judgeType: "judge-simplicity-class", scale: "CLASS",
    summary: "Reminder sending and its sender field do not belong to a loan charge calculator", displayName: "LoanChargeCalculator", file: LOAN_TERMS_EDITOR,
  });

  // when
  const printed = printedDirectionOf(reminderSendingInACalculator);

  // then
  assert.equal(printed, `   - Direction: ${BOOK_FIXES.S5_OF_A_CLASS}`);
});

test("should print the move of other work, then the removal of a wrapper of 1 value, before the rename when the class judge finds a prediction failure, and keep the general fix for a method", () => {
  // given
  const calculatorThatSends = aFindingOf({
    codeUnderReviewId: "U4", check: "S2", track: "SIMPLICITY", judgeType: "judge-simplicity-class", scale: "CLASS",
    summary: "The name LoanChargeCalculator predicts a calculation, and the class also sends reminders", displayName: "LoanChargeCalculator", file: LOAN_TERMS_EDITOR,
  });
  const methodThatSends = aFindingOf({
    codeUnderReviewId: "U5", check: "S2", track: "SIMPLICITY", judgeType: "judge-simplicity-method", scale: "METHOD",
    summary: "The name calculateCharge predicts a calculation, and the method also sends a reminder", displayName: "LoanChargeCalculator#calculateCharge", file: LOAN_TERMS_EDITOR,
  });

  // when
  const printedForTheClass = printedDirectionOf(calculatorThatSends);
  const printedForTheMethod = printedDirectionOf(methodThatSends);

  // then
  assert.equal(printedForTheClass, `   - Direction: ${BOOK_FIXES.S2_OF_A_CLASS}`);
  assert.equal(printedForTheMethod, `   - Direction: ${BOOK_FIXES.S2}`);
});

test("should print the move onto the value type when a method outside the value rebuilds it", () => {
  // given
  const rebuiltLoanTerms = aFindingOf({
    codeUnderReviewId: "U3", check: "D3", track: "DESIGN", judgeType: "judge-design-leaked-details", relation: "rebuilt value", scale: "METHOD",
    summary: "The editor builds the loan terms again from their own fields", displayName: "LoanTermsEditor#extendDueDate", file: LOAN_TERMS_EDITOR,
  });

  // when
  const printed = printedDirectionOf(rebuiltLoanTerms);

  // then
  assert.equal(printed, `   - Direction: ${BOOK_FIXES.D3_OF_A_REBUILT_VALUE}`);
});

test("should print the narrowing of the parameter before the grouping when the scoped parameters judge finds a parameter type the change widened", () => {
  // given
  const widenedLoanTerms = aFindingOf({
    codeUnderReviewId: "U7", check: "D2", track: "DESIGN", judgeType: "judge-design-scoped-parameters", scale: "CLASS",
    summary: "The loan terms now carry a member tier and a branch code that no due date calculation reads", displayName: "LoanTerms", file: LOAN_TERMS,
  });

  // when
  const printed = printedDirectionOf(widenedLoanTerms);

  // then
  assert.equal(printed, `   - Direction: ${BOOK_FIXES.D2}`);
});

test("should print the move of the rule into the domain when an operation at the edge decides a business rule", () => {
  // given
  const mapperThatDecides = aFindingOf({
    codeUnderReviewId: "U5", check: "D3", track: "DESIGN", judgeType: "judge-design-leaked-details", relation: "in or out operation", scale: "METHOD",
    summary: "The mail mapper decides which loans are overdue enough for a notice", displayName: "OverdueNoticeMapper#toMail", file: OVERDUE_MAPPER,
  });

  // when
  const printed = printedDirectionOf(mapperThatDecides);

  // then
  assert.equal(printed, `   - Direction: ${BOOK_FIXES.D3_OF_AN_IN_OR_OUT_OPERATION}`);
});

test("should print the move up or down when a core operation holds a step of its caller", () => {
  // given
  const coreWithCallerWork = aFindingOf({
    codeUnderReviewId: "U6", check: "D3", track: "DESIGN", judgeType: "judge-design-leaked-details", relation: "core operation", scale: "METHOD",
    summary: "The core takes back its own output to format it for the caller", displayName: "LoanTerms#describe", file: LOAN_TERMS,
  });

  // when
  const printed = printedDirectionOf(coreWithCallerWork);

  // then
  assert.equal(printed, `   - Direction: ${BOOK_FIXES.D3}`);
});

test("should print the test runner first when an application has no test runner and no test", () => {
  // given
  const applicationWithNoTestRunner = aFindingOf({
    codeUnderReviewId: "S1", check: "CD4", track: "TEST_PLAN", judgeType: "script", standsInFor: "judge-correctness-test-plan", scale: "APPLICATION",
    summary: "lending has no test runner and no test", displayName: "lending", file: "lending",
  });

  // when
  const printed = printedDirectionOf(applicationWithNoTestRunner);

  // then
  assert.equal(printed, `   - Direction: ${BOOK_FIXES.CD4_OF_AN_APPLICATION_WITH_NO_TEST_RUNNER}`);
});

const BRANCH_CONSOLE = "branch-console/src/components/LoanBadge.tsx";
const LOAN_DESK_TEST = "lending/src/test/java/com/example/lending/desk/LoanDeskTest.java";

test("should print the move of the rule to the serving application when a calling application decides a business rule on an entry boundary value", () => {
  // given
  const consoleDecidesTheOverdueFee = aFindingOf({
    codeUnderReviewId: "U8", check: "D3", track: "ENTRY_BOUNDARY", judgeType: "judge-design-entry-boundary", scale: "METHOD",
    summary: "The branch console decides which loans owe a late fee from the due date the lending application returns", displayName: "LoanBadge#feeLabel", file: BRANCH_CONSOLE,
  });

  // when
  const printed = printedDirectionOf(consoleDecidesTheOverdueFee);

  // then
  assert.equal(printed, `   - Direction: ${BOOK_FIXES.D3_OF_AN_ENTRY_BOUNDARY}`);
});

test("should print the naming of the hidden part when the test method judge finds a line in the wrong phase block", () => {
  // given
  const assertionInTheGiven = aFindingOf({
    codeUnderReviewId: "U2", check: "S5", track: "TEST_METHOD", judgeType: TEST_METHOD_JUDGE, scale: "METHOD",
    summary: "The given block of the test checks the due date before the loan is extended", displayName: "LoanDeskTest#shouldExtendTheDueDateWhenNoReservationWaits", file: LOAN_DESK_TEST,
  });

  // when
  const printed = printedDirectionOf(assertionInTheGiven);

  // then
  assert.equal(printed, `   - Direction: ${BOOK_FIXES.S5_OF_A_TEST_METHOD}`);
});
