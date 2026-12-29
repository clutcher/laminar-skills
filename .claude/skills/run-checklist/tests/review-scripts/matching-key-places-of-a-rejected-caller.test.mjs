import test from "node:test";
import assert from "node:assert/strict";
import { createGroupOfAll, settleTheFindings } from "./settled-findings-fixture.mjs";

const DRAFTING = "yard/src/main/java/com/example/freightyard/quotes/QuoteDrafting.java";
const ESTIMATION = "yard/src/main/java/com/example/freightyard/slots/app/PickupEstimationService.java";
const NOTICES = "yard/src/main/java/com/example/freightyard/quotes/QuoteNotices.java";

const ON_THE_CALLER = {
  number: 1, id: "U2|S1", judgeCallId: "U2", checkId: "S1", track: "DECISION", judgeType: "judge-simplicity-decision",
  summary: "Pickup slots are matched to shipments by a made-up list-size key", confidence: "high",
  file: DRAFTING, line: 23, shownName: "QuoteDrafting#draftPickupSlots", scale: "method", ownLines: { from: 19, to: 32 },
  alsoAt: [{ file: ESTIMATION, line: 24, shownName: "PickupEstimationService#estimate" }],
};

const ON_THE_OPERATION = {
  number: 2, id: "U4|S1", judgeCallId: "U4", checkId: "S1", track: "DECISION", judgeType: "judge-simplicity-decision",
  summary: "Each estimate finds its request by a key the caller makes up and reads back", confidence: "high",
  file: ESTIMATION, line: 24, shownName: "PickupEstimationService#estimate", scale: "method", ownLines: { from: 21, to: 34 },
  alsoAt: [{ file: DRAFTING, line: 23, shownName: "QuoteDrafting#draftPickupSlots" }],
};

const ON_THE_NOTICES = {
  ...ON_THE_CALLER,
  summary: "The voucher failure is decided again when the notices are read",
  file: NOTICES, line: 40, shownName: "QuoteNotices#holdsVoucherFailure", ownLines: { from: 38, to: 45 },
  alsoAt: [{ file: ESTIMATION, line: 24, shownName: "PickupEstimationService#estimate" }],
};

const MATCHING_KEY_OF_THE_OPERATION = [{ path: DRAFTING, line: 23 }, { path: ESTIMATION, line: 31 }, { path: DRAFTING, line: 29 }];

const settleWithTheCallerRejected = (findings, matchingKeyPlaces) => settleTheFindings(createGroupOfAll(findings), {
  verdicts: [{ resultId: "F1", ruling: "reject", fact: "The operation that takes the request holds the finding." }],
  matchingKeyPlacesOf: judgeCallId => (judgeCallId === "U4" ? matchingKeyPlaces : []),
});

const listSecondPlacesOfTheKept = settled => settled.kept.flatMap(finding => (finding.alsoAt || []).map(place => place.shownName));

test("should keep the caller as a second place of the kept finding when the caller makes and matches the key the operation carries, though the caller's own finding was rejected", () => {
  // given
  const findings = [ON_THE_CALLER, ON_THE_OPERATION];

  // when
  const settled = settleWithTheCallerRejected(findings, MATCHING_KEY_OF_THE_OPERATION);

  // then
  assert.deepEqual(listSecondPlacesOfTheKept(settled), ["QuoteDrafting#draftPickupSlots"]);
});

test("should drop a rejected place from the kept finding when no matching key of the kept finding lies in it", () => {
  // given
  const findings = [ON_THE_NOTICES, { ...ON_THE_OPERATION, alsoAt: [{ file: NOTICES, line: 40, shownName: "QuoteNotices#holdsVoucherFailure" }] }];

  // when
  const settled = settleWithTheCallerRejected(findings, MATCHING_KEY_OF_THE_OPERATION);

  // then
  assert.deepEqual(listSecondPlacesOfTheKept(settled), []);
});

test("should drop the rejected caller from the kept finding when the search found no matching key", () => {
  // given
  const findings = [ON_THE_CALLER, ON_THE_OPERATION];

  // when
  const settled = settleWithTheCallerRejected(findings, []);

  // then
  assert.deepEqual(listSecondPlacesOfTheKept(settled), []);
});
