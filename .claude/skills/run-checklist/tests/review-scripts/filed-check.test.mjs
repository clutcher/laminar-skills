import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const { splitFindingsByFiledCheck } = await import(path.join(scripts, "review/merge/filing/FiledCheck.mjs"));

test("should drop a prevention finding whose decision belongs to a check the screen closed", () => {
  // given
  const negativeChargeUnderValidate = { check: "CP6", decision: "Fail Fast", summary: "A negative charge reaches callers unrefused." };

  // when
  const filed = splitFindingsByFiledCheck([negativeChargeUnderValidate]);

  // then
  assert.deepEqual(filed.kept, []);
  assert.deepEqual(filed.underAnotherCheck, [negativeChargeUnderValidate]);
});

test("should keep a prevention finding whose decision is the decision of its own check", () => {
  // given
  const shapeFallback = { check: "CP1", decision: "Exclude Illegal States", summary: "Every other shape falls through to a small locker." };

  // when
  const filed = splitFindingsByFiledCheck([shapeFallback]);

  // then
  assert.deepEqual(filed.kept, [shapeFallback]);
});

test("should keep a finding that names no decision or a decision the rules do not know", () => {
  // given
  const nameFinding = { check: "S2", summary: "The name claims more than the value holds." };
  const unknownDecision = { check: "CP3", decision: "Guard the ledger", summary: "A caller sets the status directly." };

  // when
  const filed = splitFindingsByFiledCheck([nameFinding, unknownDecision]);

  // then
  assert.equal(filed.kept.length, 2);
});

const lockerRentalJudgeCall = {
  codeUnderReview: [{ id: "U4", checks: [{ id: "CP1" }, { id: "CP3" }, { id: "CP4" }, { id: "CP6" }, { id: "CP7" }] }],
  notRun: [{ codeUnderReviewId: "U4", check: "CP6", field: "receivesExternalInput" }],
};

test("should re-file a finding under the check its decision names when its call answered that check", () => {
  // given
  const missingLockerUnderProtect = { codeUnderReviewId: "U4", check: "CP3", decision: "Remove Edge Cases", summary: "A missing locker size returns nothing and every caller checks first." };

  // when
  const filed = splitFindingsByFiledCheck([missingLockerUnderProtect], lockerRentalJudgeCall);

  // then
  assert.deepEqual(filed.kept, [{ ...missingLockerUnderProtect, check: "CP4" }]);
  assert.deepEqual(filed.refiled, [missingLockerUnderProtect]);
  assert.deepEqual(filed.underAnotherCheck, []);
});

test("should drop a finding whose decision names a check its call did not answer", () => {
  // given
  const clockReadUnderEdgeCases = { codeUnderReviewId: "U4", check: "CP4", decision: "Remove Hidden Dependencies", summary: "The rental end reads the clock outside its inputs." };
  const unrefusedSizeUnderFailFast = { codeUnderReviewId: "U4", check: "CP7", decision: "Validate at the Boundary", summary: "A locker size from the request reaches the query unchecked." };

  // when
  const filed = splitFindingsByFiledCheck([clockReadUnderEdgeCases, unrefusedSizeUnderFailFast], lockerRentalJudgeCall);

  // then
  assert.deepEqual(filed.kept, []);
  assert.deepEqual(filed.refiled, []);
  assert.deepEqual(filed.underAnotherCheck, [clockReadUnderEdgeCases, unrefusedSizeUnderFailFast]);
});

test("should leave a finding untouched when it is filed under the check its decision names", () => {
  // given
  const directStatusWrite = { codeUnderReviewId: "U4", check: "CP3", decision: "Protect the State", summary: "A caller moves a rental from paid back to reserved." };

  // when
  const filed = splitFindingsByFiledCheck([directStatusWrite], lockerRentalJudgeCall);

  // then
  assert.deepEqual(filed.kept, [directStatusWrite]);
  assert.deepEqual(filed.refiled, []);
  assert.deepEqual(filed.underAnotherCheck, []);
});
