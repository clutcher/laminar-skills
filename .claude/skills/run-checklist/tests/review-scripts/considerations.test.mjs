import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { markTheConsiderations } = await import(path.join(scripts, "review/merge/filing/Considerations.mjs"));

const CUSTOMS_POLICY = "customs/src/main/java/com/example/customs/CustomsHoldPolicy.java";
const RELEASE_PLANNER = "release/src/main/java/com/example/release/ReleasePlanner.java";
const RELEASE_RULES = "release/src/main/java/com/example/release/ReleaseRules.java";
const BERTH_BOOKING = "berths/src/main/java/com/example/berths/booking/BerthBooking.java";
const BERTH_BOOKING_ENTITY = "berths/src/main/java/com/example/berths/booking/storage/BerthBookingEntity.java";
const BERTH_BOOKING_CONVERTER = "berths/src/main/java/com/example/berths/booking/storage/BerthBookingConverter.java";
const BERTH_SCHEDULE = "berths/src/main/java/com/example/berths/booking/BerthSchedule.java";

const BERTH_BOOKING_MAPPINGS = {
  names: ["BerthBookingEntity", "BerthBooking"],
  mappings: [
    { head: { path: BERTH_BOOKING_CONVERTER, line: 7, text: "public BerthBookingEntity toEntity(BerthBooking booking) {" } },
    { head: { path: BERTH_BOOKING_CONVERTER, line: 11, text: "public BerthBooking toDomain(BerthBookingEntity entity) {" }, built: { path: BERTH_BOOKING_CONVERTER, line: 12, text: "return new BerthBooking(entity.getVesselName(), entity.getBerthNumber());" } },
  ],
  leftOut: 0,
};

const APPLICATION_ROOTS = ["customs/pom.xml", "release/pom.xml", "berths/pom.xml"];

const CALLS = [
  { id: "U1", track: "DECISION", path: RELEASE_PLANNER, displayName: "ReleasePlanner#isHeldAtCustoms", name: "isHeldAtCustoms", sameDecisionAt: [{ key: "isHeldAtCustoms", kind: "NAME_STEMS", places: [{ path: CUSTOMS_POLICY, line: 12 }] }] },
  { id: "U2", track: "DECISION", path: "berths/src/main/java/com/example/berths/booking/BerthReservation.java", displayName: "BerthReservation", name: "BerthReservation", sameDecisionAt: [{ key: "BerthBooking", kind: "TWIN_MEMBERS", places: [{ path: BERTH_BOOKING, line: 5 }] }] },
  { id: "U4", track: "DECISION", path: BERTH_BOOKING_ENTITY, lines: { from: 13, to: 50 }, displayName: "BerthBookingEntity", name: "BerthBookingEntity", sameDecisionAt: [{ key: "BerthBooking", kind: "TWIN_MEMBERS", places: [{ path: BERTH_BOOKING, line: 5 }] }] },
  { id: "U5", track: "DECISION", path: BERTH_BOOKING_ENTITY, lines: { from: 13, to: 50 }, displayName: "BerthBookingEntity", name: "BerthBookingEntity", sameDecisionAt: [{ key: "BerthBooking", kind: "TWIN_MEMBERS", places: [{ path: BERTH_BOOKING, line: 5 }], mapped: BERTH_BOOKING_MAPPINGS }] },
  { id: "U3", track: "SIMPLICITY", path: RELEASE_PLANNER, displayName: "ReleasePlanner#canRelease" },
];

const repeatedDecisionOn = (codeUnderReviewId, places, fields) => ({
  codeUnderReviewId, check: "S1", confidence: "high", summary: "The customs hold rule lives in 2 places.",
  places: places.map(([file, ...lines]) => ({ file, lines, sameDecision: true })),
  ...fields,
});

test("should ask whether the applications must agree where every place of a repeated decision is in another application", () => {
  // given
  const findings = [repeatedDecisionOn("U1", [[CUSTOMS_POLICY, 12]])];

  // when
  const marked = markTheConsiderations(findings, CALLS, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked[0].consider, "Must applications `release` and `customs` always give the same answer for the system to stay correct, or is the copy kept on purpose, such as to save a remote call or to check the same input on both sides?");
  assert.equal(marked[0].confidence, "high");
});

test("should leave a repeated decision a finding where 1 of its places is in its own application", () => {
  // given
  const findings = [repeatedDecisionOn("U1", [[CUSTOMS_POLICY, 12], [RELEASE_RULES, 30]])];

  // when
  const marked = markTheConsiderations(findings, CALLS, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked[0].consider, undefined);
});

test("should ask whether near-twin types stand for 1 thing where the repeated decision rests on them alone", () => {
  // given
  const findings = [repeatedDecisionOn("U2", [[BERTH_BOOKING, 5]])];

  // when
  const marked = markTheConsiderations(findings, CALLS, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked[0].consider, "Do `BerthReservation` and `BerthBooking` stand for 1 thing that needs 1 owner, or for different things that only share members?");
});

test("should ask whether near-twin types stand for 1 thing where the repeated decision also names the lines of its own type", () => {
  // given
  const findings = [repeatedDecisionOn("U4", [[BERTH_BOOKING, 5], [BERTH_BOOKING_ENTITY, 13, 50]])];

  // when
  const marked = markTheConsiderations(findings, CALLS, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked[0].consider, "Do `BerthBookingEntity` and `BerthBooking` stand for 1 thing that needs 1 owner, or for different things that only share members?");
});

test("should keep the question a judge wrote and leave a finding of another check as it is", () => {
  // given
  const findings = [
    repeatedDecisionOn("U1", [[RELEASE_RULES, 30]], { consider: "  Is the customs check kept on the release side on purpose, to save a remote call?  " }),
    { codeUnderReviewId: "U3", check: "S2", confidence: "high", summary: "The name promises a check while the method releases the order." },
  ];

  // when
  const marked = markTheConsiderations(findings, CALLS, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.deepEqual(marked.map(finding => finding.consider), ["Is the customs check kept on the release side on purpose, to save a remote call?", undefined]);
});

test("should ask whether near-twin types stand for 1 thing where the repeated decision also names the methods that map one twin to the other", () => {
  // given
  const findings = [repeatedDecisionOn("U5", [[BERTH_BOOKING, 5], [BERTH_BOOKING_CONVERTER, 7, 11, 12]])];

  // when
  const marked = markTheConsiderations(findings, CALLS, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked[0].consider, "Do `BerthBookingEntity` and `BerthBooking` stand for 1 thing that needs 1 owner, or for different things that only share members?");
});

test("should leave a repeated decision on near-twin types a finding where it also names a place that neither twin nor a mapping between them holds", () => {
  // given
  const findings = [repeatedDecisionOn("U5", [[BERTH_BOOKING, 5], [BERTH_BOOKING_CONVERTER, 7], [BERTH_SCHEDULE, 24]])];

  // when
  const marked = markTheConsiderations(findings, CALLS, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked[0].consider, undefined);
});
