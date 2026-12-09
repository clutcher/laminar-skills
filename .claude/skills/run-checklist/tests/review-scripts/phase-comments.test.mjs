import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const { findJudgedComments } = await import(path.join(scripts, "review/prepare/selection/TrackSelection.mjs"));

const phaseComments = [
  { text: "given", line: 12, isPhaseComment: true },
  { text: "when", line: 15, isPhaseComment: true },
  { text: "then", line: 17, isPhaseComment: true },
];

test("should leave the phase comments of a production method to the script, which raises them itself", () => {
  // given
  const settleLoan = { isTest: false, comments: phaseComments };

  // when
  const judged = findJudgedComments(settleLoan);

  // then
  assert.deepEqual(judged, []);
});

test("should leave the phase comments of a test body unjudged because they show its schema", () => {
  // given
  const shouldChargeNothingWhenTheLoanIsClosed = { isTest: true, comments: phaseComments };

  // when
  const judged = findJudgedComments(shouldChargeNothingWhenTheLoanIsClosed);

  // then
  assert.deepEqual(judged, []);
});

test("should judge every other comment of a production method as before", () => {
  // given
  const rateFor = { isTest: false, comments: [{ text: "rates change every quarter", line: 4, isPhaseComment: false }] };

  // when
  const judged = findJudgedComments(rateFor);

  // then
  assert.equal(judged.length, 1);
});
