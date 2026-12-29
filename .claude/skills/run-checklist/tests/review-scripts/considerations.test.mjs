import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createJudgedCode, createPlacesOfTheSameDecision, scripts } from "./judged-code-fixture.mjs";

const { markTheConsideration } = await import(path.join(scripts, "review/findings/marks/Considerations.mjs"));

const CUSTOMS_POLICY = "customs/src/main/java/com/example/customs/CustomsHoldPolicy.java";
const RELEASE_PLANNER = "release/src/main/java/com/example/release/ReleasePlanner.java";
const RELEASE_RULES = "release/src/main/java/com/example/release/ReleaseRules.java";
const BERTH_BOOKING = "berths/src/main/java/com/example/berths/booking/BerthBooking.java";
const BERTH_BOOKING_ENTITY = "berths/src/main/java/com/example/berths/booking/storage/BerthBookingEntity.java";
const BERTH_BOOKING_CONVERTER = "berths/src/main/java/com/example/berths/booking/storage/BerthBookingConverter.java";
const BERTH_SCHEDULE = "berths/src/main/java/com/example/berths/booking/BerthSchedule.java";

const APPLICATION_ROOTS = ["customs/pom.xml", "release/pom.xml", "berths/pom.xml"];

const DECISION_JUDGE = "judge-simplicity-decision";

const RELEASE_CHECK = createJudgedCode({
  judgeType: DECISION_JUDGE, scale: "method", name: "isHeldAtCustoms", enclosing: "ReleasePlanner", file: RELEASE_PLANNER,
  enrichments: [createPlacesOfTheSameDecision([{ kind: "NAME_STEMS", name: "isHeldAtCustoms", places: [{ file: CUSTOMS_POLICY, line: 12 }] }])],
});

const RESERVATION = createJudgedCode({
  judgeType: DECISION_JUDGE, name: "BerthReservation", file: "berths/src/main/java/com/example/berths/booking/BerthReservation.java",
  enrichments: [createPlacesOfTheSameDecision([{ kind: "TWIN_MEMBERS", name: "BerthBooking", places: [{ file: BERTH_BOOKING, line: 5 }] }])],
});

const createBookingEntity = mappings => createJudgedCode({
  judgeType: DECISION_JUDGE, name: "BerthBookingEntity", file: BERTH_BOOKING_ENTITY, from: 13, to: 50,
  enrichments: [createPlacesOfTheSameDecision([{ kind: "TWIN_MEMBERS", name: "BerthBooking", places: [{ file: BERTH_BOOKING, line: 5 }], mappings }])],
});

const BOOKING_ENTITY = createBookingEntity([]);

const MAPPED_BOOKING_ENTITY = createBookingEntity([{ file: BERTH_BOOKING_CONVERTER, line: 7 }, { file: BERTH_BOOKING_CONVERTER, line: 11, builtAt: 12 }]);

const RELEASE_NAME = createJudgedCode({ judgeType: "judge-simplicity-method", scale: "method", name: "canRelease", enclosing: "ReleasePlanner", file: RELEASE_PLANNER, checkIds: ["S2"] });

const createRepeatedDecision = (places, fields) => ({
  check: "S1", confidence: "high", summary: "The customs hold rule lives in 2 places.",
  places: places.map(([file, ...lines]) => ({ file, lines, sameDecision: true })),
  ...fields,
});

test("should ask whether the applications must agree where every place of a repeated decision is in another application", () => {
  // given
  const finding = createRepeatedDecision([[CUSTOMS_POLICY, 12]]);

  // when
  const marked = markTheConsideration(finding, RELEASE_CHECK, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked.consider, "Must applications `release` and `customs` always give the same answer for the system to stay correct, or is the copy kept on purpose, such as to save a remote call or to check the same input on both sides?");
  assert.equal(marked.confidence, "high");
});

test("should leave a repeated decision a finding where 1 of its places is in its own application", () => {
  // given
  const finding = createRepeatedDecision([[CUSTOMS_POLICY, 12], [RELEASE_RULES, 30]]);

  // when
  const marked = markTheConsideration(finding, RELEASE_CHECK, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked.consider, undefined);
});

test("should ask whether near-twin types stand for 1 thing where the repeated decision rests on them alone", () => {
  // given
  const finding = createRepeatedDecision([[BERTH_BOOKING, 5]]);

  // when
  const marked = markTheConsideration(finding, RESERVATION, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked.consider, "Do `BerthReservation` and `BerthBooking` stand for 1 thing that needs 1 owner, or for different things that only share members?");
});

test("should ask whether near-twin types stand for 1 thing where the repeated decision also names the lines of its own type", () => {
  // given
  const finding = createRepeatedDecision([[BERTH_BOOKING, 5], [BERTH_BOOKING_ENTITY, 13, 50]]);

  // when
  const marked = markTheConsideration(finding, BOOKING_ENTITY, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked.consider, "Do `BerthBookingEntity` and `BerthBooking` stand for 1 thing that needs 1 owner, or for different things that only share members?");
});

test("should keep the question that a judge wrote", () => {
  // given
  const finding = createRepeatedDecision([[RELEASE_RULES, 30]], { consider: "  Is the customs check kept on the release side on purpose, to save a remote call?  " });

  // when
  const marked = markTheConsideration(finding, RELEASE_CHECK, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked.consider, "Is the customs check kept on the release side on purpose, to save a remote call?");
});

test("should leave a finding of another check as it is", () => {
  // given
  const finding = { check: "S2", confidence: "high", summary: "The name promises a check while the method releases the order." };

  // when
  const marked = markTheConsideration(finding, RELEASE_NAME, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked, finding);
});

test("should ask whether near-twin types stand for 1 thing where the repeated decision also names the methods that map one twin to the other", () => {
  // given
  const finding = createRepeatedDecision([[BERTH_BOOKING, 5], [BERTH_BOOKING_CONVERTER, 7, 11, 12]]);

  // when
  const marked = markTheConsideration(finding, MAPPED_BOOKING_ENTITY, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked.consider, "Do `BerthBookingEntity` and `BerthBooking` stand for 1 thing that needs 1 owner, or for different things that only share members?");
});

test("should leave a repeated decision on near-twin types a finding where it also names a place that neither twin nor a mapping between them holds", () => {
  // given
  const finding = createRepeatedDecision([[BERTH_BOOKING, 5], [BERTH_BOOKING_CONVERTER, 7], [BERTH_SCHEDULE, 24]]);

  // when
  const marked = markTheConsideration(finding, MAPPED_BOOKING_ENTITY, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked.consider, undefined);
});

test("should ask whether near-twin types stand for 1 thing where the repeated decision names no place outside its own type", () => {
  // given
  const finding = createRepeatedDecision([[BERTH_BOOKING_ENTITY, 13, 50]]);

  // when
  const marked = markTheConsideration(finding, BOOKING_ENTITY, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked.consider, "Do `BerthBookingEntity` and `BerthBooking` stand for 1 thing that needs 1 owner, or for different things that only share members?");
});

test("should name no application in the question where both applications have the same name", () => {
  // given
  const finding = createRepeatedDecision([["harbour/service/src/CustomsHoldPolicy.java", 12]]);
  const releaseCheck = createJudgedCode({ judgeType: DECISION_JUDGE, scale: "method", name: "isHeldAtCustoms", enclosing: "ReleasePlanner", file: "yard/service/src/ReleasePlanner.java" });

  // when
  const marked = markTheConsideration(finding, releaseCheck, { applicationRoots: ["harbour/service/pom.xml", "yard/service/pom.xml"] });

  // then
  assert.match(marked.consider, /^Must these applications always give the same answer /);
});
