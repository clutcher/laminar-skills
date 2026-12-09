import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));
const { BOOK_FIXES } = await import("./book-fixes.mjs");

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

const methodOf = displayName => {
  const [enclosing, name] = displayName.split("#");
  return { scale: "METHOD", name, displayName, enclosing };
};

const possibleFindingOf = ({ number, check, file, line, displayName, track, judgeType, summary, direction, confidence, whatWouldConfirm, ...fields }) => ({
  number, check, file, line, displayName, scale: "METHOD", abstraction: methodOf(displayName), group: track, judgeType,
  summary, direction, confidence, whatWouldConfirm: whatWouldConfirm || "", evidence: [{ file, lines: [line] }], inChange: true, ...fields,
});

const SURCHARGE_NAME = possibleFindingOf({
  number: 1, check: "S2", file: PRICING_FILE, line: 24, displayName: "ShipmentPricing#priceOf", track: "Simplicity", judgeType: "judge-simplicity-method",
  summary: "The name promises a price while the method also books the surcharge into the ledger.",
  direction: "name the booking of the surcharge", confidence: "high",
});

const SIZE_RULE_IN_LOCKERS = possibleFindingOf({
  number: 2, check: "S1", file: LOCKER_FILE, line: 31, displayName: "LockerAssignment#sizeFor", track: "Simplicity", judgeType: "judge-simplicity-decision",
  summary: "The rule that a parcel over 5 kg takes a large locker is decided here and at the counter.",
  direction: "decide the locker size in 1 place and read its answer", confidence: "moderate", whatWouldConfirm: "whether the counter must give the same size",
  alsoAt: [{ file: COUNTER_FILE, line: 18, displayName: "CounterIntake#sizeFor" }],
});

const SIZE_RULE_AT_THE_COUNTER = possibleFindingOf({
  number: 3, check: "S1", file: COUNTER_FILE, line: 18, displayName: "CounterIntake#sizeFor", track: "Simplicity", judgeType: "judge-simplicity-decision",
  summary: "The counter decides again that a parcel over 5 kg takes a large locker.",
  direction: "read the locker size the locker assignment decides", confidence: "moderate", whatWouldConfirm: "whether the counter must give the same size",
  alsoAt: [{ file: LOCKER_FILE, line: 31, displayName: "LockerAssignment#sizeFor" }],
});

const BOOKING_PATH_UNTESTED = possibleFindingOf({
  number: 4, check: "CD4", file: CONTROLLER_FILE, line: 22, displayName: "ShipmentBookingController#book", track: "Correctness · Detection", judgeType: "judge-correctness-test-plan",
  summary: "No test runs the booking from its endpoint to the stored shipment.",
  direction: "add a test that enters at the endpoint and checks the stored shipment", confidence: "moderate", whatWouldConfirm: "the requirement behind the stored opening code",
  entry: { file: CONTROLLER_FILE, line: 22, displayName: "ShipmentBookingController#book" },
  exit: { file: REPOSITORY_FILE, line: 14, displayName: "ShipmentRepository#save" },
  outcome: "a light parcel is booked into a small locker",
});

const COPY_QUESTION = "Must the locker assignment and the counter always give the same size, or is the copy kept on purpose?";

const SIZE_RULE_AS_A_QUESTION = { ...SIZE_RULE_IN_LOCKERS, number: 5, consider: COPY_QUESTION, alsoAt: [] };

const groupOf = (id, ...possibleFindings) => ({
  id, file: possibleFindings[0].file, line: possibleFindings[0].line, displayName: possibleFindings[0].displayName, scale: "METHOD",
  judgeType: possibleFindings[0].judgeType, inChange: true, possibleFindings,
});

const DUE_DATE_NAME_BY_THE_SCRIPT = possibleFindingOf({
  number: undefined, check: "S2", file: LOAN_FILE, line: 12, displayName: "LoanPolicy#dueDateFor", track: "Simplicity", judgeType: "script",
  summary: "`dueDateFor` ends with `for`, a word that relates instead of acting, so the name does not say what the method does",
  direction: "rename it verb first", confidence: "high", scriptRaised: true,
});

const FINE_RULE_IN_THE_DESK = possibleFindingOf({
  number: 1, check: "S5", file: DESK_FILE, line: 30, displayName: "LoanDesk#returnBook", track: "Simplicity", judgeType: "judge-simplicity-method",
  summary: "The name promises a return while the method also computes the late fine.",
  direction: "name the fine computation", confidence: "moderate",
});

const groupSettledByTheScript = (id, finding) => ({ ...groupOf(id, finding), verdict: { decision: "keep", confidence: "high", settledBy: "script" } });

const COVERED_BOOKING = {
  id: "P1",
  number: 6,
  abstractionPlace: { file: CONTROLLER_FILE, line: 30, displayName: "ShipmentBookingController#cancel" },
  test: { file: CONTROLLER_TEST_FILE, line: 41, displayName: "ShipmentBookingControllerTest#shouldCancelTheBooking" },
  outcome: "a cancelled booking frees its locker",
};

const refutationOf = (possibleFinding, itemId, answer, line, reason) => ({ possibleFinding, itemId, answer, line, rule: "the rule of the check", reason });

const runFolderWith = (groups, verdictsFiles, coveredPaths = []) => {
  const folder = createTemporaryFolder("laminar-refutations-test-");
  fs.mkdirSync(path.join(folder, "returns"), { recursive: true });
  fs.writeFileSync(path.join(folder, "review-abstractions.json"), JSON.stringify({ mode: "PATCH", modeReason: "no tree was given", counts: { files: 3, abstractions: 4 }, excluded: [], abstractions: [], abstractionsOfTheChange: [] }));
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ mode: "PATCH", notAnswered: [], counts: { codeUnderReview: groups.length }, codeUnderReview: [] }));
  fs.writeFileSync(path.join(folder, "merge.json"), JSON.stringify({ counts: {}, sweep: {}, dropped: [], repaired: [], groups, items: [], coveredPaths }));
  const names = verdictsFiles.map((verdictsFile, order) => {
    const name = path.join(folder, "returns", `verdicts-${order + 1}.json`);
    fs.writeFileSync(name, JSON.stringify(verdictsFile));
    return name;
  });
  return { folder, names };
};

const rendered = (groups, verdictsFiles, coveredPaths) => {
  const { folder, names } = runFolderWith(groups, verdictsFiles, coveredPaths);
  const written = new RenderStep(folder, names.join(",")).run().writeTo();
  const out = {
    written,
    review: fs.readFileSync(path.join(folder, "review.md"), "utf8"),
    evidence: fs.readFileSync(path.join(folder, "review-evidence.md"), "utf8"),
    sarif: JSON.parse(fs.readFileSync(path.join(folder, "review.sarif"), "utf8")),
  };
  fs.rmSync(folder, { recursive: true, force: true });
  return out;
};

const returnOf = ({ verdicts = [], refutations = [], notVerified = [] }) => ({ verdicts, refutations, notVerified });

const sectionOf = (evidence, heading) => evidence.split(`## ${heading}\n\n`)[1].split("\n\n## ")[0];

const readEvidenceBlockOf = (evidence, location) => evidence.split(/\n(?=\*\*`)/).find(block => block.startsWith(`**\`${location}\``));

test("should keep a not refuted possible finding as its judge wrote it and print the refutation in the evidence file", () => {
  // given
  const refutations = [refutationOf(1, "G1", "not refuted", "ShipmentPricing.java:26 ledger.book(surcharge)", "the method books the surcharge, so the name mispredicts")];

  // when
  const out = rendered([groupOf("G1", SURCHARGE_NAME)], [returnOf({ refutations })]);

  // then
  assert.match(out.review, /^1\. Method `priceOf` in `ShipmentPricing`\n   - Prediction Failure: The name promises a price/m);
  assert.doesNotMatch(out.review, /Not verified/);
  assert.match(out.evidence, /Refutation: not refuted · ShipmentPricing\.java:26 ledger\.book\(surcharge\) · the rule of the check · the method books the surcharge, so the name mispredicts\n/);
  assert.doesNotMatch(out.evidence, /Verdict: keep/);
  assert.deepEqual([out.written.counts.kept, out.written.counts.notVerified], [1, 0]);
});

test("should apply the verifier's keep on a refuted possible finding and print the refutation and the verdict", () => {
  // given
  const refutations = [refutationOf(1, "G1", "refuted", "ShipmentPricing.java:24 long priceOf(Parcel parcel)", "the name says price and the method returns a price")];
  const verdicts = [{ possibleFinding: 1, itemId: "G1", decision: "keep", fact: "line 26 books the surcharge, which the name does not predict" }];

  // when
  const out = rendered([groupOf("G1", SURCHARGE_NAME)], [returnOf({ verdicts, refutations })]);

  // then
  assert.match(out.evidence, /Refutation: refuted · ShipmentPricing\.java:24 long priceOf\(Parcel parcel\) · the rule of the check · the name says price and the method returns a price\nVerdict: keep\n/);
  assert.equal(out.written.counts.kept, 1);
});

test("should lower a refuted possible finding only below the confidence its judge gave", () => {
  // given
  const refutations = [refutationOf(2, "G1", "refuted", "LockerAssignment.java:31", "the counter reads a different weight")];
  const lowerToModerate = [{ possibleFinding: 2, itemId: "G1", decision: "lower", confidence: "moderate", fact: "the counter weighs with the box" }];
  const lowerToLow = [{ possibleFinding: 2, itemId: "G1", decision: "lower", confidence: "low", fact: "the counter weighs with the box", whatWouldConfirm: "whether the box weight counts" }];

  // when
  const sameLevel = rendered([groupOf("G1", { ...SIZE_RULE_IN_LOCKERS, alsoAt: [] })], [returnOf({ verdicts: lowerToModerate, refutations })]);
  const lowered = rendered([groupOf("G1", { ...SIZE_RULE_IN_LOCKERS, alsoAt: [] })], [returnOf({ verdicts: lowerToLow, refutations })]);

  // then
  assert.equal(sameLevel.sarif.runs[0].results[0].properties.confidence, "moderate");
  assert.doesNotMatch(sameLevel.evidence, /lowered by the verifier/);
  assert.equal(lowered.sarif.runs[0].results[0].properties.confidence, "low");
  assert.match(lowered.evidence, /Confidence: low, lowered by the verifier from moderate\nTo confirm: whether the box weight counts\nRefutation: refuted/);
});

test("should drop a refuted possible finding the verifier rejects and print its refutation under the rejection", () => {
  // given
  const refutations = [refutationOf(1, "G1", "refuted", "ShipmentPricing.java:26", "the ledger call books the price itself")];
  const verdicts = [{ possibleFinding: 1, itemId: "G1", decision: "reject", fact: "line 26 books the price itself, which the name predicts" }];

  // when
  const out = rendered([groupOf("G1", SURCHARGE_NAME)], [returnOf({ verdicts, refutations })]);

  // then
  assert.equal(out.written.counts.kept, 0);
  assert.equal(out.sarif.runs[0].results.length, 0);
  assert.match(out.evidence, /## Rejected\n\n1\. Method `priceOf` in `ShipmentPricing`\n   - Check: Prediction Failure\n   - Refutation: refuted · ShipmentPricing\.java:26 · the rule of the check · the ledger call books the price itself\n   - Rejection reason: Line 26 books the price itself, which the name predicts\./);
});

test("should mark a possible finding no refuter call answered as not verified and print it as its judge wrote it", () => {
  // given
  const notVerified = [{ possibleFinding: 1, itemId: "G1", stage: "refuter" }];

  // when
  const out = rendered([groupOf("G1", SURCHARGE_NAME)], [returnOf({ notVerified })]);

  // then
  assert.ok(out.review.includes(`   - Direction: ${BOOK_FIXES.S2}\n${NOT_VERIFIED_MARK}`));
  assert.match(out.evidence, /Not verified: no refuter call answered, so this stands as its judge wrote it/);
  assert.match(sectionOf(out.evidence, "Not verified"), /^- `[^`]+ShipmentPricing\.java:24`, S2: no refuter call answered, so it stands as its judge wrote it/);
  assert.match(out.written.banner, /0 rejected, 1 not verified,/);
  assert.equal(out.sarif.runs[0].results[0].properties.confidence, "high");
});

test("should mark a refuted possible finding no verifier call answered as not verified and print it as its judge wrote it", () => {
  // given
  const refutations = [refutationOf(1, "G1", "refuted", "ShipmentPricing.java:24", "the name says price")];
  const notVerified = [{ possibleFinding: 1, itemId: "G1", stage: "verifier" }];

  // when
  const out = rendered([groupOf("G1", SURCHARGE_NAME)], [returnOf({ refutations, notVerified })]);

  // then
  assert.ok(out.review.includes(NOT_VERIFIED_MARK));
  assert.match(sectionOf(out.evidence, "Not verified"), /S2: the refuter refuted it and no verifier call answered, so it stands as its judge wrote it/);
  assert.equal(out.written.counts.notVerified, 1);
});

test("should print a test plan possible finding as its judge wrote it and say this version sends it to no refuter", () => {
  // given
  const verdictsFile = returnOf({});

  // when
  const out = rendered([groupOf("G1", BOOKING_PATH_UNTESTED)], [verdictsFile]);

  // then
  assert.doesNotMatch(out.review, /Not verified/);
  assert.match(out.evidence, /Refutation: not sent, because this version sends no test plan or I\/O path item to the refuter/);
  assert.match(sectionOf(out.evidence, "Not verified"), /^Every possible finding and every covered path sent to a second read came back\.\n\nNot sent to a second read:\n- `[^`]+ShipmentBookingController\.java:22`, CD4: this version sends no test plan or I\/O path item to the refuter$/);
  assert.equal(out.written.counts.kept, 1);
});

const THE_MOCKED_SERVICE = "The test mocks the booking service at line 52, so the path stops above the exit boundary.";

test("should keep a covered path the refuter did not refute under already covered with its refutation in the evidence file", () => {
  // given
  const verdictsFile = returnOf({ refutations: [refutationOf(6, "P1", "not refuted", `${CONTROLLER_TEST_FILE}:41`, "The test posts the cancel request through the framework.")] });

  // when
  const out = rendered([], [verdictsFile], [COVERED_BOOKING]);

  // then
  assert.match(out.review, /### Already covered\n\n- `ShipmentBookingController#cancel` by `ShipmentBookingControllerTest#shouldCancelTheBooking`\n/);
  assert.doesNotMatch(out.review, /\(not verified/);
  assert.match(out.evidence, /Covered paths:\n- [^\n]+`ShipmentBookingController#cancel` by [^\n]+\n  Refutation: not refuted · [^\n]+The test posts the cancel request through the framework\./);
  assert.equal(sectionOf(out.evidence, "Not verified"), "Every possible finding and every covered path sent to a second read came back.");
});

test("should keep a refuted covered path the verifier keeps under already covered with its verdict in the evidence file", () => {
  // given
  const verdictsFile = returnOf({
    refutations: [refutationOf(6, "P1", "refuted", `${CONTROLLER_TEST_FILE}:52`, THE_MOCKED_SERVICE)],
    verdicts: [{ possibleFinding: 6, decision: "keep", fact: "Line 52 stubs the clock only and the booking service runs." }],
  });

  // when
  const out = rendered([], [verdictsFile], [COVERED_BOOKING]);

  // then
  assert.match(out.review, /### Already covered\n\n- `ShipmentBookingController#cancel` by `ShipmentBookingControllerTest#shouldCancelTheBooking`\n/);
  assert.match(out.evidence, /  Refutation: refuted · [^\n]+\n  Verdict: keep/);
  assert.deepEqual(out.written.counts.unmatchedVerdicts, 0);
});

test("should turn a refuted covered path the verifier rejects into an integration test needed and name it under rejected with its refutation", () => {
  // given
  const verdictsFile = returnOf({
    refutations: [refutationOf(6, "P1", "refuted", `${CONTROLLER_TEST_FILE}:52`, THE_MOCKED_SERVICE)],
    verdicts: [{ possibleFinding: 6, decision: "reject", fact: THE_MOCKED_SERVICE }],
  });

  // when
  const out = rendered([], [verdictsFile], [COVERED_BOOKING]);

  // then
  assert.doesNotMatch(out.review, /Already covered/);
  assert.match(out.review, /## Correctness · Detection\n\n### Production code\n\n1\. Method `cancel` in `ShipmentBookingController`\n   - Integration Test Needed: The test mocks the booking service at line 52, so the path stops above the exit boundary\.\n   - Path: enters at `ShipmentBookingController#cancel`, checks a cancelled booking frees its locker\.\n[\s\S]*   - Confidence: Low\./);
  assert.doesNotMatch(out.evidence, /Covered paths:/);
  assert.match(sectionOf(out.evidence, "Rejected"), /^Covered paths the verifier rejected, so each prints as an Integration Test Needed finding and nowhere as covered:\n- `[^`]+ShipmentBookingController\.java:30`, `ShipmentBookingController#cancel` by `[^`]+:41`, `ShipmentBookingControllerTest#shouldCancelTheBooking`, checks a cancelled booking frees its locker\n  Refutation: refuted · [^\n]+\n  Rejection reason: The test mocks the booking service at line 52, so the path stops above the exit boundary\.$/);
  assert.deepEqual([out.written.counts.kept, out.written.counts.rejected, out.written.counts.unmatchedVerdicts], [1, 0, 0]);
});

test("should mark a covered path no refuter call answered as not verified and keep it under already covered", () => {
  // given
  const verdictsFile = returnOf({ notVerified: [{ possibleFinding: 6, stage: "refuter" }] });

  // when
  const out = rendered([], [verdictsFile], [COVERED_BOOKING]);

  // then
  assert.match(out.review, /- `ShipmentBookingController#cancel` by `ShipmentBookingControllerTest#shouldCancelTheBooking` \(not verified: the second read did not finish, so this is as its judge wrote it\)/);
  assert.match(sectionOf(out.evidence, "Not verified"), /- `[^`]+ShipmentBookingController\.java:30`, `ShipmentBookingController#cancel` by [^\n]+: no refuter call answered, so it stays covered as its judge wrote it/);
});

test("should print a consideration the refuter did not read as today, with no refutation line and no mark", () => {
  // given
  const verdictsFile = returnOf({});

  // when
  const out = rendered([groupOf("G1", SIZE_RULE_AS_A_QUESTION)], [verdictsFile]);

  // then
  assert.match(out.review, /## To consider\n\n1\. Method `sizeFor` in `LockerAssignment`\n   - Incomplete Mental Model: Must the locker assignment/);
  assert.doesNotMatch(out.review, /Not verified/);
  assert.doesNotMatch(out.evidence, /Refutation:/);
  assert.equal(sectionOf(out.evidence, "Not verified"), "Every possible finding and every covered path sent to a second read came back.");
});

test("should keep a refuted consideration as a question when the verifier lowers it, and drop it when the verifier rejects it", () => {
  // given
  const refutations = [refutationOf(5, "G1", "refuted", "CounterIntake.java:18", "the counter reads its own scale")];
  const lowered = [{ possibleFinding: 5, itemId: "G1", decision: "lower", confidence: "low", fact: "the counter reads its own scale" }];
  const rejected = [{ possibleFinding: 5, itemId: "G1", decision: "reject", fact: "the counter reads the size the locker assignment returns" }];

  // when
  const keptAsAQuestion = rendered([groupOf("G1", SIZE_RULE_AS_A_QUESTION)], [returnOf({ verdicts: lowered, refutations })]);
  const dropped = rendered([groupOf("G1", SIZE_RULE_AS_A_QUESTION)], [returnOf({ verdicts: rejected, refutations })]);

  // then
  assert.deepEqual([keptAsAQuestion.written.counts.considered, keptAsAQuestion.written.counts.kept], [1, 0]);
  assert.doesNotMatch(keptAsAQuestion.evidence, /lowered by the verifier/);
  assert.deepEqual([dropped.written.counts.considered, dropped.written.counts.rejected], [0, 1]);
});

test("should combine 2 checks of 1 item where the verifier rules on a refuted possible finding, at no confidence above the judges'", () => {
  // given
  const edgeCase = possibleFindingOf({
    number: 1, check: "CP4", file: PRICING_FILE, line: 30, displayName: "ShipmentPricing#weightOf", track: "Correctness · Prevention", judgeType: "judge-correctness-prevention",
    summary: "A parcel with no weight is priced as a normal parcel.", direction: "define the missing weight out", confidence: "moderate", whatWouldConfirm: "whether a parcel can arrive unweighed",
  });
  const failFast = { ...edgeCase, number: 2, check: "CP7", summary: "A parcel with no weight goes on in silence.", direction: "fail when the weight is missing", confidence: "low" };
  const refutations = [refutationOf(1, "G1", "refuted", "ShipmentPricing.java:30", "the weight is checked before"), refutationOf(2, "G1", "not refuted", "ShipmentPricing.java:31", "nothing stops the parcel")];
  const verdicts = [{ possibleFinding: 1, itemId: "G1", decision: "combine", checks: ["CP4", "CP7"], confidence: "high", fact: "both read line 30", summary: "A parcel with no weight has no decided price." }];

  // when
  const out = rendered([groupOf("G1", edgeCase, failFast)], [returnOf({ verdicts, refutations })]);

  // then
  assert.ok(out.review.includes("   - Remove Edge Cases / Fail Fast: A parcel with no weight has no decided price."));
  assert.deepEqual([out.sarif.runs[0].results.length, out.sarif.runs[0].results[0].properties.confidence], [1, "low"]);
});

test("should join the verdicts files of 2 verify waves into 1 set of verdicts", () => {
  // given
  const firstWave = returnOf({
    refutations: [refutationOf(1, "G1", "refuted", "ShipmentPricing.java:26", "the ledger call books the price itself")],
    verdicts: [{ possibleFinding: 1, itemId: "G1", decision: "reject", fact: "line 26 books the price itself" }],
  });
  const secondWave = returnOf({
    refutations: [refutationOf(2, "G2", "refuted", "LockerAssignment.java:31", "the counter weighs with the box")],
    verdicts: [{ possibleFinding: 2, itemId: "G2", decision: "lower", confidence: "low", fact: "the counter weighs with the box", whatWouldConfirm: "whether the box weight counts" }],
  });
  const groups = [groupOf("G1", SURCHARGE_NAME), groupOf("G2", { ...SIZE_RULE_IN_LOCKERS, alsoAt: [] })];

  // when
  const inWaves = rendered(groups, [firstWave, secondWave]);
  const inOneFile = rendered(groups, [returnOf({ refutations: [...firstWave.refutations, ...secondWave.refutations], verdicts: [...firstWave.verdicts, ...secondWave.verdicts] })]);

  // then
  assert.deepEqual([inWaves.written.counts.rejected, inWaves.written.counts.kept, inWaves.sarif.runs[0].results[0].properties.confidence], [1, 1, "low"]);
  assert.equal(inWaves.review.split("\n").slice(1).join("\n"), inOneFile.review.split("\n").slice(1).join("\n"));
});

test("should lead a grouped item with the first surviving possible finding and name no place of the rejected one", () => {
  // given
  const refutations = [refutationOf(2, "G1", "refuted", "LockerAssignment.java:31", "the locker reads the size the counter sent")];
  const verdicts = [{ possibleFinding: 2, itemId: "G1", decision: "reject", fact: "line 31 reads the size the counter sent" }];

  // when
  const out = rendered([groupOf("G1", SIZE_RULE_IN_LOCKERS, SIZE_RULE_AT_THE_COUNTER)], [returnOf({ verdicts, refutations: [...refutations, refutationOf(3, "G1", "not refuted", "CounterIntake.java:18", "the counter decides the size")] })]);

  // then
  assert.match(out.review, /^1\. Method `sizeFor` in `CounterIntake`\n   - Incomplete Mental Model: The counter decides again/m);
  assert.doesNotMatch(out.review, /LockerAssignment/);
  assert.deepEqual(out.sarif.runs[0].results.map(result => [result.locations[0].physicalLocation.artifactLocation.uri, (result.relatedLocations || []).length]), [[COUNTER_FILE, 0]]);
  assert.equal(out.written.counts.rejected, 1);
});

test("should keep the other places of a grouped item when the possible finding the verifier rejects is not its lead", () => {
  // given
  const thirdCopy = { file: `${MAIN}/returns/domain/ReturnIntake.java`, line: 12, displayName: "ReturnIntake#sizeFor" };
  const lead = { ...SIZE_RULE_IN_LOCKERS, alsoAt: [...SIZE_RULE_IN_LOCKERS.alsoAt, thirdCopy] };
  const verdicts = [{ possibleFinding: 3, itemId: "G1", decision: "reject", fact: "line 18 reads the size the locker assignment returns" }];
  const refutations = [refutationOf(2, "G1", "not refuted", "LockerAssignment.java:31", "the size is decided here"), refutationOf(3, "G1", "refuted", "CounterIntake.java:18", "the counter reads the size")];

  // when
  const out = rendered([groupOf("G1", lead, SIZE_RULE_AT_THE_COUNTER)], [returnOf({ verdicts, refutations })]);

  // then
  assert.match(out.review, /^1\. Method `sizeFor` in `LockerAssignment`\n/m);
  assert.ok(out.review.includes("   - Also in `ReturnIntake#sizeFor`."));
  assert.doesNotMatch(out.review, /CounterIntake/);
});

test("should list a verdict on a number no possible finding holds among the verdicts with no item", () => {
  // given
  const verdicts = [{ possibleFinding: 9, itemId: "G4", decision: "reject", fact: "line 9 is a blank line" }];

  // when
  const out = rendered([groupOf("G1", SURCHARGE_NAME)], [returnOf({ verdicts, refutations: [refutationOf(1, "G1", "not refuted", "ShipmentPricing.java:26", "the name mispredicts")] })]);

  // then
  assert.equal(out.written.counts.unmatchedVerdicts, 1);
  assert.match(out.evidence, /## Verdicts with no item\n\n- G4: no possible finding has this number\n/);
});

test("should number the possible findings in item order when the draft carries no numbers", () => {
  // given
  const unnumbered = [groupOf("G1", { ...SURCHARGE_NAME, number: undefined }), groupOf("G2", { ...SIZE_RULE_IN_LOCKERS, number: undefined, alsoAt: [] })];
  const verdicts = [{ possibleFinding: 2, itemId: "G2", decision: "reject", fact: "line 31 reads the size the counter sent" }];
  const refutations = [refutationOf(1, "G1", "not refuted", "ShipmentPricing.java:26", "the name mispredicts"), refutationOf(2, "G2", "refuted", "LockerAssignment.java:31", "the size is read")];

  // when
  const out = rendered(unnumbered, [returnOf({ verdicts, refutations })]);

  // then
  assert.deepEqual([out.written.counts.kept, out.written.counts.rejected], [1, 1]);
  assert.deepEqual(out.sarif.runs[0].results.map(result => result.ruleId), ["S2"]);
});

test("should print no refutation under a script finding when a judge finding after it was not refuted", () => {
  // given
  const refutations = [refutationOf(1, "G2", "not refuted", "LoanDesk.java:31 fine = lateDays * dailyFineRate", "the fine is a detail of returning")];

  // when
  const out = rendered([groupSettledByTheScript("G1", DUE_DATE_NAME_BY_THE_SCRIPT), groupOf("G2", FINE_RULE_IN_THE_DESK)], [returnOf({ refutations })]);

  // then
  assert.doesNotMatch(readEvidenceBlockOf(out.evidence, `${LOAN_FILE}:12`), /^Refutation:/m);
  assert.match(readEvidenceBlockOf(out.evidence, `${DESK_FILE}:30`), /^Refutation: not refuted · LoanDesk\.java:31/m);
});

test("should print no verdict under a script finding when the verifier kept a refuted judge finding after it", () => {
  // given
  const refutations = [refutationOf(1, "G2", "refuted", "LoanDesk.java:30 void returnBook(Loan loan)", "returning a book includes its fine")];
  const verdicts = [{ possibleFinding: 1, itemId: "G2", decision: "keep", fact: "line 31 computes the fine, which the name does not predict" }];

  // when
  const out = rendered([groupSettledByTheScript("G1", DUE_DATE_NAME_BY_THE_SCRIPT), groupOf("G2", FINE_RULE_IN_THE_DESK)], [returnOf({ verdicts, refutations })]);

  // then
  const scriptBlock = readEvidenceBlockOf(out.evidence, `${LOAN_FILE}:12`);
  assert.doesNotMatch(scriptBlock, /^Refutation:/m);
  assert.doesNotMatch(scriptBlock, /^Verdict: keep/m);
  assert.match(readEvidenceBlockOf(out.evidence, `${DESK_FILE}:30`), /^Refutation: refuted · LoanDesk\.java:30[^\n]*\nVerdict: keep$/m);
});
