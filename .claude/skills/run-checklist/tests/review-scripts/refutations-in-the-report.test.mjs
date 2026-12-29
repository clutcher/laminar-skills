import test from "node:test";
import assert from "node:assert/strict";
import { BOOK_FIXES } from "./book-fixes.mjs";
import { writeTheReports } from "./report-fixture.mjs";

const MAIN = "parcel-locker/src/main/java/com/example/lockerpost";
const PRICING_FILE = `${MAIN}/shipment/domain/ShipmentPricing.java`;
const LOCKER_FILE = `${MAIN}/locker/domain/LockerAssignment.java`;
const COUNTER_FILE = `${MAIN}/counter/domain/CounterIntake.java`;
const CONTROLLER_FILE = `${MAIN}/shipment/web/ShipmentBookingController.java`;
const REPOSITORY_FILE = `${MAIN}/shipment/adapter/ShipmentRepository.java`;
const CONTROLLER_TEST_FILE = "parcel-locker/src/test/java/com/example/lockerpost/shipment/web/ShipmentBookingControllerTest.java";
const LOAN_FILE = `${MAIN}/loan/domain/LoanPolicy.java`;
const DESK_FILE = `${MAIN}/loan/desk/LoanDesk.java`;

const NOT_VERIFIED_MARK = "   - Not verified: the second read did not finish, so this is as its judge wrote it.";

const createFinding = ({ number, file, line, shownName, whatWouldConfirm = "", ...fields }) => ({
  id: `F${number}`, judgeCallId: `U${number}`, file, line, shownName, scale: "method", enclosingName: shownName.split("#")[0], whatWouldConfirm, citedLines: [{ field: "evidence", file, line, text: "" }], inChange: true, ...fields,
});

const SURCHARGE_NAME = createFinding({
  number: 1, checkId: "S2", file: PRICING_FILE, line: 24, shownName: "ShipmentPricing#priceOf", judgeType: "judge-simplicity-method",
  summary: "The name promises a price while the method also books the surcharge into the ledger.",
  confidence: "high",
});

const SIZE_RULE_IN_LOCKERS = createFinding({
  number: 2, checkId: "S1", file: LOCKER_FILE, line: 31, shownName: "LockerAssignment#sizeFor", judgeType: "judge-simplicity-decision",
  summary: "The rule that a parcel over 5 kg takes a large locker is decided here and at the counter.",
  confidence: "moderate", whatWouldConfirm: "whether the counter must give the same size",
  alsoAt: [{ file: COUNTER_FILE, line: 18, shownName: "CounterIntake#sizeFor" }],
});

const SIZE_RULE_AT_THE_COUNTER = createFinding({
  number: 3, checkId: "S1", file: COUNTER_FILE, line: 18, shownName: "CounterIntake#sizeFor", judgeType: "judge-simplicity-decision",
  summary: "The counter decides again that a parcel over 5 kg takes a large locker.",
  confidence: "moderate", whatWouldConfirm: "whether the counter must give the same size",
  alsoAt: [{ file: LOCKER_FILE, line: 31, shownName: "LockerAssignment#sizeFor" }],
});

const BOOKING_PATH_UNTESTED = createFinding({
  number: 4, checkId: "CD4", file: CONTROLLER_FILE, line: 22, shownName: "ShipmentBookingController#book", judgeType: "judge-correctness-test-plan",
  summary: "No test runs the booking from its endpoint to the stored shipment.",
  confidence: "moderate", whatWouldConfirm: "the requirement behind the stored opening code",
  entry: { file: CONTROLLER_FILE, line: 22, shownName: "ShipmentBookingController#book" },
  exit: { file: REPOSITORY_FILE, line: 14, shownName: "ShipmentRepository#save" },
  outcome: "a light parcel is booked into a small locker",
});

const COPY_QUESTION = "Must the locker assignment and the counter always give the same size, or is the copy kept on purpose?";

const SIZE_RULE_AS_A_QUESTION = { ...SIZE_RULE_IN_LOCKERS, id: "F5", consider: COPY_QUESTION, alsoAt: [] };

const groupOf = (id, ...findings) => ({
  id, file: findings[0].file, line: findings[0].line, shownName: findings[0].shownName, scale: "method", judgeType: findings[0].judgeType, inChange: true, findings,
});

const DUE_DATE_NAME_BY_THE_SCRIPT = createFinding({
  number: 7, checkId: "S2", file: LOAN_FILE, line: 12, shownName: "LoanPolicy#dueDateFor", judgeType: "script",
  summary: "`dueDateFor` ends with `for`, a word that relates instead of acting, so the name does not say what the method does",
  confidence: "high", scriptCheck: "methodNameWithARelatingWord",
});

const FINE_RULE_IN_THE_DESK = createFinding({
  number: 1, checkId: "S5", file: DESK_FILE, line: 30, shownName: "LoanDesk#returnBook", judgeType: "judge-simplicity-method",
  summary: "The name promises a return while the method also computes the late fine.",
  confidence: "moderate",
});

const COVERED_BOOKING = {
  id: "P1", judgeCallId: "U6", checkId: "CD4", judgeType: "judge-correctness-test-plan", file: CONTROLLER_FILE, line: 30, shownName: "ShipmentBookingController#cancel", citedLines: [],
  test: { file: CONTROLLER_TEST_FILE, line: 41, shownName: "ShipmentBookingControllerTest#shouldCancelTheBooking" },
  outcome: "a cancelled booking frees its locker",
};

const refutationOf = (resultId, answer, line, reason) => ({ resultId, isRefuted: answer === "refuted", line, rule: "the rule of the check", reason });

const sectionOf = (evidence, heading) => evidence.split(`## ${heading}\n\n`)[1].split("\n\n## ")[0];

const readEvidenceBlockOf = (evidence, location) => evidence.split(/\n(?=\*\*`)/).find(block => block.startsWith(`**\`${location}\``));

test("should keep a not refuted finding as its judge wrote it and print the refutation in the evidence file", () => {
  // given
  const refutationAttempts = [refutationOf("F1", "not refuted", "ShipmentPricing.java:26 ledger.book(surcharge)", "the method books the surcharge, so the name mispredicts")];

  // when
  const out = writeTheReports({ groups: [groupOf("G1", SURCHARGE_NAME)], secondLook: { refutationAttempts } });

  // then
  assert.match(out.review, /^1\. Method `priceOf` in `ShipmentPricing`\n   - Prediction Failure: The name promises a price/m);
  assert.doesNotMatch(out.review, /Not verified/);
  assert.match(out.evidence, /Refutation: not refuted · ShipmentPricing\.java:26 ledger\.book\(surcharge\) · the rule of the check · the method books the surcharge, so the name mispredicts\n/);
  assert.doesNotMatch(out.evidence, /Verdict: keep/);
  assert.deepEqual([out.settled.kept.length, out.settled.notVerified.length], [1, 0]);
});

test("should apply the verifier's keep on a refuted finding and print the refutation and the verdict", () => {
  // given
  const refutationAttempts = [refutationOf("F1", "refuted", "ShipmentPricing.java:24 long priceOf(Parcel parcel)", "the name says price and the method returns a price")];
  const verdicts = [{ resultId: "F1", ruling: "keep", fact: "line 26 books the surcharge, which the name does not predict" }];

  // when
  const out = writeTheReports({ groups: [groupOf("G1", SURCHARGE_NAME)], secondLook: { verdicts, refutationAttempts } });

  // then
  assert.match(out.evidence, /Refutation: refuted · ShipmentPricing\.java:24 long priceOf\(Parcel parcel\) · the rule of the check · the name says price and the method returns a price\nVerdict: keep\n/);
  assert.equal(out.settled.kept.length, 1);
});

test("should lower a refuted finding only below the confidence its judge gave", () => {
  // given
  const refutationAttempts = [refutationOf("F2", "refuted", "LockerAssignment.java:31", "the counter reads a different weight")];
  const lowerToModerate = [{ resultId: "F2", ruling: "lower", confidence: "moderate", fact: "the counter weighs with the box" }];
  const lowerToLow = [{ resultId: "F2", ruling: "lower", confidence: "low", fact: "the counter weighs with the box", whatWouldConfirm: "whether the box weight counts" }];

  // when
  const sameLevel = writeTheReports({ groups: [groupOf("G1", { ...SIZE_RULE_IN_LOCKERS, alsoAt: [] })], secondLook: { verdicts: lowerToModerate, refutationAttempts } });
  const lowered = writeTheReports({ groups: [groupOf("G1", { ...SIZE_RULE_IN_LOCKERS, alsoAt: [] })], secondLook: { verdicts: lowerToLow, refutationAttempts } });

  // then
  assert.equal(sameLevel.sarif.runs[0].results[0].properties.confidence, "moderate");
  assert.doesNotMatch(sameLevel.evidence, /lowered by the verifier/);
  assert.equal(lowered.sarif.runs[0].results[0].properties.confidence, "low");
  assert.match(lowered.evidence, /Confidence: low, lowered by the verifier from moderate\nTo confirm: whether the box weight counts\nRefutation: refuted/);
});

test("should drop a refuted finding the verifier rejects and print its refutation under the rejection", () => {
  // given
  const refutationAttempts = [refutationOf("F1", "refuted", "ShipmentPricing.java:26", "the ledger call books the price itself")];
  const verdicts = [{ resultId: "F1", ruling: "reject", fact: "line 26 books the price itself, which the name predicts" }];

  // when
  const out = writeTheReports({ groups: [groupOf("G1", SURCHARGE_NAME)], secondLook: { verdicts, refutationAttempts } });

  // then
  assert.equal(out.settled.kept.length, 0);
  assert.equal(out.sarif.runs[0].results.length, 0);
  assert.match(out.evidence, /## Rejected\n\n1\. Method `priceOf` in `ShipmentPricing`\n   - Check: Prediction Failure\n   - Refutation: refuted · ShipmentPricing\.java:26 · the rule of the check · the ledger call books the price itself\n   - Rejection reason: Line 26 books the price itself, which the name predicts\./);
});

test("should mark a finding no refuter call answered as not verified and print it as its judge wrote it", () => {
  // given
  const missingLooks = [{ resultId: "F1", slot: "refute" }];

  // when
  const out = writeTheReports({ groups: [groupOf("G1", SURCHARGE_NAME)], secondLook: { missingLooks } });

  // then
  assert.ok(out.review.includes(`   - Direction: ${BOOK_FIXES.S2}\n${NOT_VERIFIED_MARK}`));
  assert.match(out.evidence, /Not verified: no refuter call answered, so this stands as its judge wrote it/);
  assert.match(sectionOf(out.evidence, "Not verified"), /^- `[^`]+ShipmentPricing\.java:24`, S2: no refuter call answered, so it stands as its judge wrote it/);
  assert.deepEqual([out.settled.rejected.length, out.settled.notVerified.length], [0, 1]);
  assert.equal(out.sarif.runs[0].results[0].properties.confidence, "high");
});

test("should mark a refuted finding no verifier call answered as not verified and print it as its judge wrote it", () => {
  // given
  const refutationAttempts = [refutationOf("F1", "refuted", "ShipmentPricing.java:24", "the name says price")];
  const missingLooks = [{ resultId: "F1", slot: "verify" }];

  // when
  const out = writeTheReports({ groups: [groupOf("G1", SURCHARGE_NAME)], secondLook: { refutationAttempts, missingLooks } });

  // then
  assert.ok(out.review.includes(NOT_VERIFIED_MARK));
  assert.match(sectionOf(out.evidence, "Not verified"), /S2: the refuter refuted it and no verifier call answered, so it stands as its judge wrote it/);
  assert.equal(out.settled.notVerified.length, 1);
});

test("should print a test plan finding as its judge wrote it and say this version sends it to no refuter", () => {
  // given
  const verdictsFile = {};

  // when
  const out = writeTheReports({ groups: [groupOf("G1", BOOKING_PATH_UNTESTED)], secondLook: verdictsFile });

  // then
  assert.doesNotMatch(out.review, /Not verified/);
  assert.match(out.evidence, /Refutation: not sent, because this version sends no test plan or I\/O path item to the refuter/);
  assert.match(sectionOf(out.evidence, "Not verified"), /^Every possible finding and every covered path sent to a second read came back\.\n\nNot sent to a second read:\n- `[^`]+ShipmentBookingController\.java:22`, CD4: this version sends no test plan or I\/O path item to the refuter$/);
  assert.equal(out.settled.kept.length, 1);
});

const THE_MOCKED_SERVICE = "The test mocks the booking service at line 52, so the path stops above the exit boundary.";

test("should keep a covered path the refuter did not refute under already covered with its refutation in the evidence file", () => {
  // given
  const verdictsFile = { refutationAttempts: [refutationOf("P1", "not refuted", `${CONTROLLER_TEST_FILE}:41`, "The test posts the cancel request through the framework.")] };

  // when
  const out = writeTheReports({ groups: [], coveredPaths: [COVERED_BOOKING], secondLook: verdictsFile });

  // then
  assert.match(out.review, /### Already covered\n\n- `ShipmentBookingController#cancel` by `ShipmentBookingControllerTest#shouldCancelTheBooking`\n/);
  assert.doesNotMatch(out.review, /\(not verified/);
  assert.match(out.evidence, /Covered paths:\n- [^\n]+`ShipmentBookingController#cancel` by [^\n]+\n  Refutation: not refuted · [^\n]+The test posts the cancel request through the framework\./);
  assert.equal(sectionOf(out.evidence, "Not verified"), "Every possible finding and every covered path sent to a second read came back.");
});

test("should keep a refuted covered path the verifier keeps under already covered with its verdict in the evidence file", () => {
  // given
  const verdictsFile = {
    refutationAttempts: [refutationOf("P1", "refuted", `${CONTROLLER_TEST_FILE}:52`, THE_MOCKED_SERVICE)],
    verdicts: [{ resultId: "P1", ruling: "keep", fact: "Line 52 stubs the clock only and the booking service runs." }],
  };

  // when
  const out = writeTheReports({ groups: [], coveredPaths: [COVERED_BOOKING], secondLook: verdictsFile });

  // then
  assert.match(out.review, /### Already covered\n\n- `ShipmentBookingController#cancel` by `ShipmentBookingControllerTest#shouldCancelTheBooking`\n/);
  assert.match(out.evidence, /  Refutation: refuted · [^\n]+\n  Verdict: keep/);
});

test("should turn a refuted covered path the verifier rejects into an integration test needed and name it under rejected with its refutation", () => {
  // given
  const verdictsFile = {
    refutationAttempts: [refutationOf("P1", "refuted", `${CONTROLLER_TEST_FILE}:52`, THE_MOCKED_SERVICE)],
    verdicts: [{ resultId: "P1", ruling: "reject", fact: THE_MOCKED_SERVICE }],
  };

  // when
  const out = writeTheReports({ groups: [], coveredPaths: [COVERED_BOOKING], secondLook: verdictsFile, mode: "PATCH" });

  // then
  assert.doesNotMatch(out.review, /Already covered/);
  assert.match(out.review, /## Correctness · Detection\n\n### Production code\n\n1\. Method `cancel` in `ShipmentBookingController`\n   - Integration Test Needed: The test mocks the booking service at line 52, so the path stops above the exit boundary\.\n   - Path: enters at `ShipmentBookingController#cancel`, checks a cancelled booking frees its locker\.\n[\s\S]*   - Confidence: Low\./);
  assert.doesNotMatch(out.evidence, /Covered paths:/);
  assert.match(sectionOf(out.evidence, "Rejected"), /^Covered paths the verifier rejected, so each prints as an Integration Test Needed finding and nowhere as covered:\n- `[^`]+ShipmentBookingController\.java:30`, `ShipmentBookingController#cancel` by `[^`]+:41`, `ShipmentBookingControllerTest#shouldCancelTheBooking`, checks a cancelled booking frees its locker\n  Refutation: refuted · [^\n]+\n  Rejection reason: The test mocks the booking service at line 52, so the path stops above the exit boundary\.$/);
  assert.deepEqual([out.settled.kept.length, out.settled.rejected.length], [1, 0]);
});

test("should mark a covered path no refuter call answered as not verified and keep it under already covered", () => {
  // given
  const verdictsFile = { missingLooks: [{ resultId: "P1", slot: "refute" }] };

  // when
  const out = writeTheReports({ groups: [], coveredPaths: [COVERED_BOOKING], secondLook: verdictsFile });

  // then
  assert.match(out.review, /- `ShipmentBookingController#cancel` by `ShipmentBookingControllerTest#shouldCancelTheBooking` \(not verified: the second read did not finish, so this is as its judge wrote it\)/);
  assert.match(sectionOf(out.evidence, "Not verified"), /- `[^`]+ShipmentBookingController\.java:30`, `ShipmentBookingController#cancel` by [^\n]+: no refuter call answered, so it stays covered as its judge wrote it/);
});

test("should print a consideration the refuter did not read as today, with no refutation line and no mark", () => {
  // given
  const verdictsFile = {};

  // when
  const out = writeTheReports({ groups: [groupOf("G1", SIZE_RULE_AS_A_QUESTION)], secondLook: verdictsFile });

  // then
  assert.match(out.review, /## To consider\n\n1\. Method `sizeFor` in `LockerAssignment`\n   - Incomplete Mental Model: Must the locker assignment/);
  assert.doesNotMatch(out.review, /Not verified/);
  assert.doesNotMatch(out.evidence, /Refutation:/);
  assert.equal(sectionOf(out.evidence, "Not verified"), "Every possible finding and every covered path sent to a second read came back.");
});

test("should keep a refuted consideration as a question when the verifier lowers it, and drop it when the verifier rejects it", () => {
  // given
  const refutationAttempts = [refutationOf("F5", "refuted", "CounterIntake.java:18", "the counter reads its own scale")];
  const lowered = [{ resultId: "F5", ruling: "lower", confidence: "low", fact: "the counter reads its own scale" }];
  const rejected = [{ resultId: "F5", ruling: "reject", fact: "the counter reads the size the locker assignment returns" }];

  // when
  const keptAsAQuestion = writeTheReports({ groups: [groupOf("G1", SIZE_RULE_AS_A_QUESTION)], secondLook: { verdicts: lowered, refutationAttempts } });
  const dropped = writeTheReports({ groups: [groupOf("G1", SIZE_RULE_AS_A_QUESTION)], secondLook: { verdicts: rejected, refutationAttempts } });

  // then
  assert.deepEqual([keptAsAQuestion.settled.considered.length, keptAsAQuestion.settled.kept.length], [1, 0]);
  assert.doesNotMatch(keptAsAQuestion.evidence, /lowered by the verifier/);
  assert.deepEqual([dropped.settled.considered.length, dropped.settled.rejected.length], [0, 1]);
});

test("should combine 2 checks of 1 item where the verifier rules on a refuted finding, at no confidence above the judges'", () => {
  // given
  const edgeCase = createFinding({
    number: 1, checkId: "CP4", file: PRICING_FILE, line: 30, shownName: "ShipmentPricing#weightOf", judgeType: "judge-correctness-prevention",
    summary: "A parcel with no weight is priced as a normal parcel.", confidence: "moderate", whatWouldConfirm: "whether a parcel can arrive unweighed",
  });
  const failFast = { ...edgeCase, id: "F2", checkId: "CP7", summary: "A parcel with no weight goes on in silence.", confidence: "low" };
  const refutationAttempts = [refutationOf("F1", "refuted", "ShipmentPricing.java:30", "the weight is checked before"), refutationOf("F2", "not refuted", "ShipmentPricing.java:31", "nothing stops the parcel")];
  const verdicts = [{ resultId: "F1", ruling: "combine", memberIds: ["F1", "F2"], confidence: "high", fact: "both read line 30", summary: "A parcel with no weight has no decided price." }];

  // when
  const out = writeTheReports({ groups: [groupOf("G1", edgeCase, failFast)], secondLook: { verdicts, refutationAttempts } });

  // then
  assert.ok(out.review.includes("   - Remove Edge Cases / Fail Fast: A parcel with no weight has no decided price."));
  assert.deepEqual([out.sarif.runs[0].results.length, out.sarif.runs[0].results[0].properties.confidence], [1, "low"]);
});

test("should lead a grouped item with the first surviving finding and name no place of the rejected one", () => {
  // given
  const refutationAttempts = [refutationOf("F2", "refuted", "LockerAssignment.java:31", "the locker reads the size the counter sent")];
  const verdicts = [{ resultId: "F2", ruling: "reject", fact: "line 31 reads the size the counter sent" }];

  // when
  const out = writeTheReports({ groups: [groupOf("G1", SIZE_RULE_IN_LOCKERS, SIZE_RULE_AT_THE_COUNTER)], secondLook: { verdicts, refutationAttempts: [...refutationAttempts, refutationOf("F3", "not refuted", "CounterIntake.java:18", "the counter decides the size")] } });

  // then
  assert.match(out.review, /^1\. Method `sizeFor` in `CounterIntake`\n   - Incomplete Mental Model: The counter decides again/m);
  assert.doesNotMatch(out.review, /LockerAssignment/);
  assert.deepEqual(out.sarif.runs[0].results.map(result => [result.locations[0].physicalLocation.artifactLocation.uri, (result.relatedLocations || []).length]), [[COUNTER_FILE, 0]]);
  assert.equal(out.settled.rejected.length, 1);
});

test("should keep the other places of a grouped item when the finding the verifier rejects is not its lead", () => {
  // given
  const thirdCopy = { file: `${MAIN}/returns/domain/ReturnIntake.java`, line: 12, shownName: "ReturnIntake#sizeFor" };
  const lead = { ...SIZE_RULE_IN_LOCKERS, alsoAt: [...SIZE_RULE_IN_LOCKERS.alsoAt, thirdCopy] };
  const verdicts = [{ resultId: "F3", ruling: "reject", fact: "line 18 reads the size the locker assignment returns" }];
  const refutationAttempts = [refutationOf("F2", "not refuted", "LockerAssignment.java:31", "the size is decided here"), refutationOf("F3", "refuted", "CounterIntake.java:18", "the counter reads the size")];

  // when
  const out = writeTheReports({ groups: [groupOf("G1", lead, SIZE_RULE_AT_THE_COUNTER)], secondLook: { verdicts, refutationAttempts } });

  // then
  assert.match(out.review, /^1\. Method `sizeFor` in `LockerAssignment`\n/m);
  assert.ok(out.review.includes("   - Also in `ReturnIntake#sizeFor`."));
  assert.doesNotMatch(out.review, /CounterIntake/);
});

test("should list a verdict that the engine dropped among the verdicts with no item, with its reason", () => {
  // given
  const droppedVerdicts = [{ verdict: { resultId: "possible finding 9", ruling: "reject", fact: "line 9 is a blank line" }, reason: "it names no refuted result of the list that the verifier was asked about" }];

  // when
  const out = writeTheReports({ groups: [groupOf("G1", SURCHARGE_NAME)], secondLook: { refutationAttempts: [refutationOf("F1", "not refuted", "ShipmentPricing.java:26", "the name mispredicts")], droppedVerdicts } });

  // then
  assert.match(out.evidence, /## Verdicts with no item\n\n- 9: no possible finding has this number\n/);
});

test("should print no refutation under a script finding when a judge finding after it was not refuted", () => {
  // given
  const refutationAttempts = [refutationOf("F1", "not refuted", "LoanDesk.java:31 fine = lateDays * dailyFineRate", "the fine is a detail of returning")];

  // when
  const out = writeTheReports({ groups: [groupOf("G1", DUE_DATE_NAME_BY_THE_SCRIPT), groupOf("G2", FINE_RULE_IN_THE_DESK)], secondLook: { refutationAttempts } });

  // then
  assert.doesNotMatch(readEvidenceBlockOf(out.evidence, `${LOAN_FILE}:12`), /^Refutation:/m);
  assert.match(readEvidenceBlockOf(out.evidence, `${DESK_FILE}:30`), /^Refutation: not refuted · LoanDesk\.java:31/m);
});

test("should print no verdict under a script finding when the verifier kept a refuted judge finding after it", () => {
  // given
  const refutationAttempts = [refutationOf("F1", "refuted", "LoanDesk.java:30 void returnBook(Loan loan)", "returning a book includes its fine")];
  const verdicts = [{ resultId: "F1", ruling: "keep", fact: "line 31 computes the fine, which the name does not predict" }];

  // when
  const out = writeTheReports({ groups: [groupOf("G1", DUE_DATE_NAME_BY_THE_SCRIPT), groupOf("G2", FINE_RULE_IN_THE_DESK)], secondLook: { verdicts, refutationAttempts } });

  // then
  const scriptBlock = readEvidenceBlockOf(out.evidence, `${LOAN_FILE}:12`);
  assert.doesNotMatch(scriptBlock, /^Refutation:/m);
  assert.doesNotMatch(scriptBlock, /^Verdict: keep/m);
  assert.match(readEvidenceBlockOf(out.evidence, `${DESK_FILE}:30`), /^Refutation: refuted · LoanDesk\.java:30[^\n]*\nVerdict: keep$/m);
});
