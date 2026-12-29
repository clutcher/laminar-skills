import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { RESULTS_FOLDER } from "./resultsFixture.mjs";

const { CheckResult } = await import(path.join(RESULTS_FOLDER, "../checks/check-result/CheckResult.mjs"));
const { CheckState } = await import(path.join(RESULTS_FOLDER, "../checks/check-result/CheckState.mjs"));
const { NotCheckedCause, NotCheckedReason } = await import(path.join(RESULTS_FOLDER, "../checks/check-result/NotCheckedReason.mjs"));

const TARGET = Object.freeze({ ids: ["design:/order"] });

const FAILURE_OF_THE_ORDER = Object.freeze({ isAQuestion: () => false });

const QUESTION_ON_THE_ORDER = Object.freeze({ isAQuestion: () => true });

const MISSING_ANSWER = new NotCheckedReason({ cause: NotCheckedCause.ANSWER_IS_MISSING, unansweredStepNames: ["whatTheNamePredicts"] });

const createResult = overrides => CheckResult.createFromTheSteps({ target: TARGET, checkId: "PF/misleadingName", failure: "Prediction Failure", findings: [], isAnyStepAsked: true, steps: {}, ...overrides });

for (const [condition, overrides, state] of [
  ["a failure stands beside a missing answer", { findings: [FAILURE_OF_THE_ORDER], reasonOfAMissingAnswer: MISSING_ANSWER }, CheckState.FAIL],
  ["a question stands beside a missing answer", { findings: [QUESTION_ON_THE_ORDER], reasonOfAMissingAnswer: MISSING_ANSWER }, CheckState.NOT_JUDGED],
  ["only a question stands", { findings: [QUESTION_ON_THE_ORDER] }, CheckState.TO_CONSIDER],
  ["no finding stands and a step was asked", {}, CheckState.PASS],
  ["no finding stands and no step was asked", { isAnyStepAsked: false }, CheckState.NOT_ASKED],
]) {
  test(`should give the state ${state} when ${condition}`, () => {
    // when
    const result = createResult(overrides);

    // then
    assert.equal(result.determineState(), state);
  });
}

const DETAILS_BY_CAUSE_MAP = new Map([
  [NotCheckedCause.ANSWER_IS_MISSING, { unansweredStepNames: ["whatTheNamePredicts"] }],
  [NotCheckedCause.ANSWER_ON_ANOTHER_TARGET_IS_MISSING, { unansweredTargets: [TARGET] }],
  [NotCheckedCause.NARROWED_BY_THE_PROJECT, { narrowedAt: { text: "no names of orders", place: { source: ".claude/rules/conventions/names.md" } } }],
  [NotCheckedCause.ANSWER_COULD_NOT_BE_USED, { unusableBecause: ["no line it names is in the code"] }],
]);

const CAUSES_OF_A_CHECK_NOT_JUDGED = [NotCheckedCause.ANSWER_IS_MISSING, NotCheckedCause.ANSWER_ON_ANOTHER_TARGET_IS_MISSING, NotCheckedCause.LEFT_OUT_BY_WHAT_WAS_PREPARED, NotCheckedCause.ANSWER_COULD_NOT_BE_USED];

for (const cause of Object.values(NotCheckedCause)) {
  test(`should give a check result with the cause "${cause}" the state of its cause`, () => {
    // given
    const notCheckedReason = new NotCheckedReason({ cause, ...DETAILS_BY_CAUSE_MAP.get(cause) });

    // when
    const result = new CheckResult({ target: TARGET, checkId: "PF/misleadingName", failure: "Prediction Failure", notCheckedReason });

    // then
    assert.equal(result.determineState(), CAUSES_OF_A_CHECK_NOT_JUDGED.includes(cause) ? CheckState.NOT_JUDGED : CheckState.NOT_ASKED);
  });
}

for (const [condition, reason, words] of [
  ["the cause is none of the list", { cause: "too long" }, '"too long" is no cause'],
  ["a missing answer names no step", { cause: NotCheckedCause.ANSWER_IS_MISSING, unansweredStepNames: [] }, 'needs "unansweredStepNames"'],
  ["a removal holds the line of a narrowing", { cause: NotCheckedCause.REMOVED, narrowedAt: { text: "line" } }, 'takes no "narrowedAt"'],
]) {
  test(`should stop when ${condition}`, () => {
    // when
    const createReason = () => new NotCheckedReason(reason);

    // then
    assert.throws(createReason, error => error.message.includes(words));
  });
}

test("should stop when a check result holds a finding beside a reason why it was not checked", () => {
  // when
  const createResultWithBoth = () => new CheckResult({ target: TARGET, checkId: "PF/misleadingName", failure: "Prediction Failure", findings: [FAILURE_OF_THE_ORDER], notCheckedReason: MISSING_ANSWER });

  // then
  assert.throws(createResultWithBoth, /holds a finding beside the reason/);
});
