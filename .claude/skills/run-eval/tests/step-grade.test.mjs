import { test } from "node:test";
import assert from "node:assert/strict";
import { createPartyFile, NO_NARROWINGS, PARTY_ORDER_ID } from "../../run-checklist/tests/abstraction-review/matchFixture.mjs";
import { readShippedChecks } from "../../run-checklist/tests/abstraction-review/planFixture.mjs";
import { matchChecksToAbstractions } from "../../run-checklist/tests/abstraction-review/handBuiltFilesFixture.mjs";
import { formatStepGradeLine, formatStepSummaryLines, gradeTheStep, listAnswersOfThePairs, StepGradeStop } from "../scripts/abstraction-eval/StepGrade.mjs";

const STEP = { check: "IM/decisionInSeveralPlaces", step: "whereElseItIsDecided" };

const SAME_DECISION_FORM = { reason: { type: "text", words: 15 }, samePoint: { type: "numbers", of: "otherDecisions" } };

const createExpectedAnswer = answer => ({ check: "IM/decisionInSeveralPlaces", abstraction: "design:/free-shipping", step: "whereElseItIsDecided", answer });

const createAnswerFile = answer => ({ ...STEP, call: { target: { ids: ["design:/free-shipping"] }, answerForm: SAME_DECISION_FORM }, answer });

test("shouldMeetAClosedFieldWhenOnlyTheTextAndTheOrderDiffer", () => {
  const grades = gradeTheStep(STEP, [createExpectedAnswer({ samePoint: [2, 3] })], [createAnswerFile({ reason: "both say when an order ships free", samePoint: [3, 2] })]);

  assert.deepEqual(grades.map(grade => [grade.field, grade.isMet]), [["samePoint", true]]);
  assert.deepEqual(formatStepSummaryLines(grades), ["samePoint: 1/1 right", "0 call(s) with no answer"]);
});

test("shouldShowBothValuesWhenAClosedFieldDiffers", () => {
  const [grade] = gradeTheStep(STEP, [createExpectedAnswer({ samePoint: [2] })], [createAnswerFile({ reason: "both say when an order ships free", samePoint: [] })]);

  assert.equal(formatStepGradeLine(grade), "FAIL  IM/decisionInSeveralPlaces/whereElseItIsDecided design:/free-shipping samePoint: expected [2], got []");
});

test("shouldFailTheCallWhenTheRunHoldsNoAnswerOfIt", () => {
  const grades = gradeTheStep(STEP, [createExpectedAnswer({ samePoint: [] })], []);

  assert.equal(formatStepGradeLine(grades[0]), "FAIL  IM/decisionInSeveralPlaces/whereElseItIsDecided design:/free-shipping: no answer");
  assert.deepEqual(formatStepSummaryLines(grades), ["1 call(s) with no answer"]);
});

test("shouldStopWhenTheAnswersFileHoldsNoAnswerOfTheStep", () => {
  assert.throws(() => gradeTheStep({ check: "PF/misleadingName", step: "whatTheNamePredicts" }, [createExpectedAnswer({ samePoint: [] })], []), StepGradeStop);
});

test("shouldGradeTheEachOnceMembersAndNotTheNumberOfEachItem", () => {
  const form = {
    purposes: { type: "list", eachOnce: { field: "number", of: "innerAbstractions" }, item: { number: { type: "number", of: "innerAbstractions" } } },
    parts: { type: "list", eachOnce: { field: "members", of: "innerAbstractions" }, item: { members: { type: "numbers", of: "innerAbstractions" } } },
  };
  const answer = { purposes: [{ number: 1 }, { number: 2 }], parts: [{ members: [1, 2] }] };
  const answerFile = { ...STEP, call: { target: { ids: ["design:/free-shipping"] }, answerForm: form }, answer };

  const grades = gradeTheStep(STEP, [createExpectedAnswer(answer)], [answerFile]);

  assert.deepEqual(grades.map(grade => grade.field), ["parts.members"]);
});

const STEP_OF_THE_STATEMENTS = { check: "PF/misleadingName", step: "whatEachStatementDoes" };

const createVerdicts = (...verdicts) => ({ verdicts: verdicts.map(([number, verdict]) => ({ number, verdict })) });

for (const [condition, foundAnswer, isMet] of [
  ["2 statements swap their verdicts", createVerdicts([1, "wrong"], [2, "expected"]), false],
  ["only the order of the statements differs", createVerdicts([2, "wrong"], [1, "expected"]), true],
]) {
  test(`should${isMet ? "" : "Not"}MeetTheVerdictsOfTheStatementsWhen: ${condition}`, async () => {
    const misleadingName = (await readShippedChecks()).find(({ id }) => id === STEP_OF_THE_STATEMENTS.check);
    const expected = { ...STEP_OF_THE_STATEMENTS, abstraction: PARTY_ORDER_ID, answer: createVerdicts([1, "expected"], [2, "wrong"]) };

    const grades = gradeTheStep(STEP_OF_THE_STATEMENTS, [expected], [{ ...STEP_OF_THE_STATEMENTS, call: { target: { ids: [PARTY_ORDER_ID] }, answerForm: misleadingName.steps.whatEachStatementDoes.answer }, answer: foundAnswer }]);

    assert.deepEqual(grades.map(grade => [grade.field, grade.isMet]), [["verdicts.verdict", isMet]]);
  });
}

test("shouldFindTheAnswerOfACallThatASecondCheckShares", async () => {
  const detailsAmongParts = (await readShippedChecks()).find(({ id }) => id === "UP/detailsAmongParts");
  const { pairs } = matchChecksToAbstractions(createPartyFile(), [detailsAmongParts, { ...detailsAmongParts, id: "UP/sameDetails" }], NO_NARROWINGS);

  const answerFiles = listAnswersOfThePairs(pairs, () => ({ first: "none", groups: [] }));

  assert.deepEqual(answerFiles.filter(({ step }) => step === "innerAbstractionsWhichAreTogether").map(({ check, call }) => [check, call.target.ids]), [
    ["UP/detailsAmongParts", [PARTY_ORDER_ID]],
    ["UP/sameDetails", [PARTY_ORDER_ID]],
  ]);
});
