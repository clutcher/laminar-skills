import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildFixGroups } = await import(path.join(scripts, "review/merge/draft/FixGroup.mjs"));
const { buildDraftReport } = await import(path.join(scripts, "review/merge/draft/DraftReport.mjs"));
const { SettledFindings } = await import(path.join(scripts, "review/render/verdicts/SettledFindings.mjs"));
const { buildReaderReport } = await import(path.join(scripts, "review/render/reports/ReaderReport.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));
const { BOOK_FIXES } = await import("./book-fixes.mjs");

const GATE_TEST = "harbour-ferry/src/test/java/com/example/ferry/boarding/BoardingGateTest.java";
const DESK_TEST = "harbour-ferry/src/test/java/com/example/ferry/booking/BookingDeskTest.java";

const quotedLinesOf = (file, from, texts) => texts.map((text, order) => ({ file, line: from + order, text }));

const stackedPhasesOf = (file, from, outcome) => quotedLinesOf(file, from, [
  "// when",
  "// then",
  "assertThat(gate.admit(ticket))",
  `.isEqualTo(${outcome});`,
]);

const phaseFindingOf = ({ file = GATE_TEST, enclosingClass = "BoardingGateTest", test: testName, from, quotes, inChange = true, confidence = "high" }) => ({
  possibleFindingId: `${testName}|S4`, check: "S4", track: "TEST_METHOD", judgeType: "judge-correctness-simplicity-test-method",
  file, line: from, displayName: `${enclosingClass}#${testName}`, scale: "METHOD", confidence, inChange,
  abstraction: { scale: "METHOD", name: testName, displayName: `${enclosingClass}#${testName}`, enclosing: enclosingClass },
  ownLines: { from: from - 4, to: from + 6 },
  summary: `${testName} stacks the when and then comments over 1 statement, so the phases merge`,
  direction: "hold the result of the admission in a value under the when comment and assert it under the then comment",
  quotes: quotes || stackedPhasesOf(file, from, "ADMITTED"),
});

const ADMITS_A_VALID_TICKET = phaseFindingOf({ test: "shouldAdmitTheHolderOfAValidTicket", from: 20 });
const REFUSES_A_FULL_SAILING = phaseFindingOf({ test: "shouldRefuseBoardingWhenTheSailingIsFull", from: 34, quotes: stackedPhasesOf(GATE_TEST, 34, "REFUSED") });
const REFUSES_AN_EXPIRED_TICKET = phaseFindingOf({ test: "shouldRefuseBoardingWhenTheTicketHasExpired", from: 48, quotes: stackedPhasesOf(GATE_TEST, 48, "EXPIRED") });
const ADMITS_A_CHILD_WITH_AN_ADULT = phaseFindingOf({ test: "shouldAdmitAChildTravellingWithAnAdult", from: 62 });

const FOUR_COPIES_OF_ONE_SHAPE = [ADMITS_A_VALID_TICKET, REFUSES_A_FULL_SAILING, REFUSES_AN_EXPIRED_TICKET, ADMITS_A_CHILD_WITH_AN_ADULT];

const ACTION_INSIDE_THE_GIVEN = phaseFindingOf({
  test: "shouldCloseTheGateWhenTheLastPassengerBoards", from: 76,
  quotes: quotedLinesOf(GATE_TEST, 76, ["// given", "gate.board(lastPassenger);", "// then", "assertThat(gate.isClosed()).isTrue();"]),
});

const SAME_SHAPE_IN_ANOTHER_TEST_CLASS = phaseFindingOf({ file: DESK_TEST, enclosingClass: "BookingDeskTest", test: "shouldAdmitTheHolderOfAValidTicket", from: 20 });

const keepEveryCheck = groups => new Map(groups.map(group => [group.id, [{ itemId: group.id, check: "S4", decision: "keep" }]]));

test("should hold 4 tests with the same stacked phases in 1 test class as 1 item led by the first test", () => {
  // given
  const findings = FOUR_COPIES_OF_ONE_SHAPE;

  // when
  const groups = buildFixGroups(findings);

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].displayName, "BoardingGateTest#shouldAdmitTheHolderOfAValidTicket");
  assert.equal(groups[0].possibleFindings.length, 4);
});

test("should list the other 3 tests under Also in of the 1 draft entry the verifier reads", () => {
  // given
  const groups = buildFixGroups(FOUR_COPIES_OF_ONE_SHAPE);

  // when
  const draft = buildDraftReport(groups);

  // then
  assert.ok(draft.includes([
    "1. [G1] Method `shouldAdmitTheHolderOfAValidTicket` in `BoardingGateTest`",
    "   - Compression Failure: ShouldAdmitTheHolderOfAValidTicket stacks the when and then comments over 1 statement, so the phases merge.",
    `   - Direction: ${BOOK_FIXES.S4}`,
    "   - Also in `BoardingGateTest#shouldRefuseBoardingWhenTheSailingIsFull`; `BoardingGateTest#shouldRefuseBoardingWhenTheTicketHasExpired`; `BoardingGateTest#shouldAdmitAChildTravellingWithAnAdult`.",
  ].join("\n")));
  assert.equal(draft.match(/^\d+\. /gm).length, 1);
});

test("should show 1 entry in the review and keep every test as its own result in the SARIF file", () => {
  // given
  const groups = buildFixGroups(FOUR_COPIES_OF_ONE_SHAPE);
  const settled = new SettledFindings(groups, keepEveryCheck(groups));

  // when
  const review = buildReaderReport({ banner: "**Run**", settled, covered: [] });
  const sarif = JSON.parse(buildSarifReport(settled.kept, "0.0.0"));

  // then
  assert.equal(review.match(/^\d+\. /gm).length, 1);
  assert.deepEqual(sarif.runs[0].results.map(result => result.properties.abstraction), [
    "BoardingGateTest#shouldAdmitTheHolderOfAValidTicket",
    "BoardingGateTest#shouldRefuseBoardingWhenTheSailingIsFull",
    "BoardingGateTest#shouldRefuseBoardingWhenTheTicketHasExpired",
    "BoardingGateTest#shouldAdmitAChildTravellingWithAnAdult",
  ]);
});

test("should reject every test of the entry, each with its own place, when the verifier rejects the check of the entry", () => {
  // given
  const groups = buildFixGroups(FOUR_COPIES_OF_ONE_SHAPE);
  const verdicts = new Map([[groups[0].id, [{ itemId: groups[0].id, check: "S4", decision: "reject", fact: "line 21 holds the admission in a value of its own" }]]]);

  // when
  const settled = new SettledFindings(groups, verdicts);

  // then
  assert.equal(settled.kept.length, 0);
  assert.deepEqual(settled.rejected.map(finding => finding.displayName), FOUR_COPIES_OF_ONE_SHAPE.map(finding => finding.displayName));
});

test("should hold 2 lost schemas of 1 test class as 1 item even where the tests quote different shapes", () => {
  // given
  const findings = [ADMITS_A_VALID_TICKET, ACTION_INSIDE_THE_GIVEN];

  // when
  const groups = buildFixGroups(findings);

  // then
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].possibleFindings.map(possibleFinding => possibleFinding.displayName), [
    "BoardingGateTest#shouldAdmitTheHolderOfAValidTicket",
    "BoardingGateTest#shouldCloseTheGateWhenTheLastPassengerBoards",
  ]);
});

test("should keep 2 items when 2 tests of 1 class share a check other than the lost schema but quote different shapes", () => {
  // given
  const asTestBehavior = finding => ({ ...finding, check: "CD2", possibleFindingId: finding.possibleFindingId.replace("S4", "CD2") });
  const findings = [asTestBehavior(ADMITS_A_VALID_TICKET), asTestBehavior(ACTION_INSIDE_THE_GIVEN)];

  // when
  const groups = buildFixGroups(findings);

  // then
  assert.deepEqual(groups.map(group => group.displayName), [
    "BoardingGateTest#shouldAdmitTheHolderOfAValidTicket",
    "BoardingGateTest#shouldCloseTheGateWhenTheLastPassengerBoards",
  ]);
});

test("should keep 2 items when the same shape sits in 2 different test classes", () => {
  // given
  const findings = [ADMITS_A_VALID_TICKET, SAME_SHAPE_IN_ANOTHER_TEST_CLASS];

  // when
  const groups = buildFixGroups(findings);

  // then
  assert.equal(groups.length, 2);
});

test("should keep 2 items when 1 copy of the shape is in the change and the other in existing code", () => {
  // given
  const existingCopy = { ...REFUSES_A_FULL_SAILING, inChange: false };

  // when
  const groups = buildFixGroups([ADMITS_A_VALID_TICKET, existingCopy]);

  // then
  assert.equal(groups.length, 2);
});

const FARE_TABLE = "harbour-ferry/src/main/java/com/example/ferry/fares/FareTable.java";
const DESK = "harbour-ferry/src/main/java/com/example/ferry/booking/BookingDesk.java";
const GATE = "harbour-ferry/src/main/java/com/example/ferry/boarding/BoardingGate.java";

const CHILD_AGE_IN_THE_FARES = { file: FARE_TABLE, line: 18, text: "if (passenger.age() < 12) {" };
const CHILD_AGE_AT_THE_DESK = { file: DESK, line: 41, text: "boolean child = passenger.age() < 12;" };
const CHILD_AGE_AT_THE_GATE = { file: GATE, line: 27, text: "if (passenger.age() < 12 && !passenger.travelsWithAnAdult()) {" };

const decisionFindingOf = ({ possibleFindingId, file, displayName, line, alsoAt, quotes }) => ({
  possibleFindingId, check: "S1", track: "DECISION", judgeType: "judge-simplicity-decision", file, line, displayName, scale: "METHOD", confidence: "high", inChange: true,
  abstraction: { scale: "METHOD", displayName, enclosing: displayName.split("#")[0] },
  ownLines: { from: line - 2, to: line + 6 },
  summary: "the age below which a passenger travels as a child is decided here and again in other places",
  direction: "give the child age 1 owner that every place asks",
  alsoAt, quotes,
});

const placeOf = (file, line, displayName) => ({ file, line, displayName });

const IN_THE_FARES = placeOf(FARE_TABLE, 18, "FareTable#fareFor");
const AT_THE_DESK = placeOf(DESK, 41, "BookingDesk#book");
const AT_THE_GATE = placeOf(GATE, 27, "BoardingGate#admit");

const THREE_COPIES_OF_ONE_DECISION = [
  decisionFindingOf({ possibleFindingId: "U1|S1", ...IN_THE_FARES, alsoAt: [AT_THE_DESK, AT_THE_GATE], quotes: [CHILD_AGE_IN_THE_FARES, CHILD_AGE_AT_THE_DESK, CHILD_AGE_AT_THE_GATE] }),
  decisionFindingOf({ possibleFindingId: "U2|S1", ...AT_THE_DESK, alsoAt: [IN_THE_FARES, AT_THE_GATE], quotes: [CHILD_AGE_AT_THE_DESK, CHILD_AGE_IN_THE_FARES] }),
  decisionFindingOf({ possibleFindingId: "U3|S1", ...AT_THE_GATE, alsoAt: [IN_THE_FARES], quotes: [CHILD_AGE_AT_THE_GATE, CHILD_AGE_IN_THE_FARES] }),
];

test("should hold 3 findings of 1 repeated decision as 1 item when each names the others among its places", () => {
  // given
  const findings = THREE_COPIES_OF_ONE_DECISION;

  // when
  const groups = buildFixGroups(findings);

  // then
  assert.equal(groups.length, 1);
  const lead = groups[0].possibleFindings[0];
  assert.deepEqual([lead.displayName, ...lead.alsoAt.map(place => place.displayName)].sort(), ["BoardingGate#admit", "BookingDesk#book", "FareTable#fareFor"]);
});

test("should keep 2 items when 2 decisions repeated between the same 2 classes share no quoted line", () => {
  // given
  const seatLimitAtTheDesk = decisionFindingOf({
    possibleFindingId: "U5|S1", ...placeOf(DESK, 55, "BookingDesk#reserveSeats"), alsoAt: [placeOf(GATE, 33, "BoardingGate#countSeats")],
    quotes: [{ file: DESK, line: 55, text: "if (seats > 9) {" }, { file: GATE, line: 33, text: "return Math.min(seats, 9);" }],
  });
  const seatLimitAtTheGate = decisionFindingOf({
    possibleFindingId: "U6|S1", ...placeOf(GATE, 33, "BoardingGate#countSeats"), alsoAt: [placeOf(DESK, 55, "BookingDesk#reserveSeats")],
    quotes: [{ file: GATE, line: 34, text: "boolean group = seats >= 10;" }, { file: DESK, line: 57, text: "boolean group = seats >= 10;" }],
  });

  // when
  const groups = buildFixGroups([seatLimitAtTheDesk, seatLimitAtTheGate]);

  // then
  assert.equal(groups.length, 2);
});
