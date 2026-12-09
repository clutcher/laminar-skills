import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { SettledFindings } = await import(path.join(scripts, "review/render/verdicts/SettledFindings.mjs"));

const DRAFTING = "yard/src/main/java/com/example/freightyard/quotes/QuoteDrafting.java";
const ESTIMATION = "yard/src/main/java/com/example/freightyard/slots/app/PickupEstimationService.java";
const NOTICES = "yard/src/main/java/com/example/freightyard/quotes/QuoteNotices.java";

const ON_THE_CALLER = {
  number: 1, possibleFindingId: "U2|S1", codeUnderReviewId: "U2", check: "S1", track: "DECISION", judgeType: "judge-simplicity-decision",
  summary: "Pickup slots are matched to shipments by a made-up list-size key", confidence: "high",
  file: DRAFTING, line: 23, displayName: "QuoteDrafting#draftPickupSlots", scale: "METHOD", ownLines: { from: 19, to: 32 },
  alsoAt: [{ file: ESTIMATION, line: 24, displayName: "PickupEstimationService#estimate" }],
};

const ON_THE_OPERATION = {
  number: 2, possibleFindingId: "U4|S1", codeUnderReviewId: "U4", check: "S1", track: "DECISION", judgeType: "judge-simplicity-decision",
  summary: "Each estimate finds its request by a key the caller makes up and reads back", confidence: "high",
  file: ESTIMATION, line: 24, displayName: "PickupEstimationService#estimate", scale: "METHOD", ownLines: { from: 21, to: 34 },
  alsoAt: [{ file: DRAFTING, line: 23, displayName: "QuoteDrafting#draftPickupSlots" }],
};

const ON_THE_NOTICES = {
  ...ON_THE_CALLER,
  summary: "The voucher failure is decided again when the notices are read",
  file: NOTICES, line: 40, displayName: "QuoteNotices#holdsVoucherFailure", ownLines: { from: 38, to: 45 },
  alsoAt: [{ file: ESTIMATION, line: 24, displayName: "PickupEstimationService#estimate" }],
};

const MATCHING_KEY_OF_THE_OPERATION = {
  id: "U4",
  sameDecisionAt: [{
    kind: "MATCHING_KEY", key: "PickupRequest.requestKey", places: [
      { path: DRAFTING, line: 23, role: "made" },
      { path: ESTIMATION, line: 31, role: "carried" },
      { path: DRAFTING, line: 29, role: "matched" },
    ],
  }],
};

const settleWithTheCallerRejected = (findings, everyCodeUnderReview) => {
  const groups = [{ id: "G1", judgeType: "judge-simplicity-decision", possibleFindings: findings }];
  const returns = new Map([["G1", [
    { itemId: "G1", possibleFinding: 1, check: "S1", decision: "reject", fact: "The operation that takes the request holds the finding." },
    { itemId: "G1", possibleFinding: 2, check: "S1", decision: "keep" },
  ]]]);
  return new SettledFindings(groups, returns, [], everyCodeUnderReview);
};

const listSecondPlacesOfTheKept = settled => settled.kept.flatMap(finding => (finding.alsoAt || []).map(place => place.displayName));

test("should keep the caller as a second place of the kept finding when the caller makes and matches the key the operation carries, though the caller's own finding was rejected", () => {
  // given
  const findings = [ON_THE_CALLER, ON_THE_OPERATION];

  // when
  const settled = settleWithTheCallerRejected(findings, [MATCHING_KEY_OF_THE_OPERATION]);

  // then
  assert.deepEqual(listSecondPlacesOfTheKept(settled), ["QuoteDrafting#draftPickupSlots"]);
});

test("should drop a rejected place from the kept finding when no matching key of the kept finding lies in it", () => {
  // given
  const findings = [ON_THE_NOTICES, { ...ON_THE_OPERATION, alsoAt: [{ file: NOTICES, line: 40, displayName: "QuoteNotices#holdsVoucherFailure" }] }];

  // when
  const settled = settleWithTheCallerRejected(findings, [MATCHING_KEY_OF_THE_OPERATION]);

  // then
  assert.deepEqual(listSecondPlacesOfTheKept(settled), []);
});

test("should drop the rejected caller from the kept finding when the code under review lists no matching key", () => {
  // given
  const findings = [ON_THE_CALLER, ON_THE_OPERATION];

  // when
  const settled = settleWithTheCallerRejected(findings, [{ id: "U4", sameDecisionAt: [] }]);

  // then
  assert.deepEqual(listSecondPlacesOfTheKept(settled), []);
});
