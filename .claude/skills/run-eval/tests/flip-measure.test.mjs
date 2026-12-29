import { test } from "node:test";
import assert from "node:assert/strict";
import { formatFlipReport, measureFlips } from "../scripts/abstraction-eval/FlipMeasure.mjs";

const NAME_LABEL = "UP1 design:/order";

const NAME_FORM = {
  answers: {
    type: "list",
    item: { members: { type: "numbers", of: "innerAbstractions" }, nameIs: { type: "text", words: 10 }, isName: { type: "yesOrNo" } },
  },
};

const createResult = (state, steps = {}, findings = []) => ({ target: { ids: ["design:/order"] }, checkId: "UP/detailsAmongParts", state, findings, steps });

const createNameStep = answer => ({ whetherNameIsTheSmallerThing: { state: "answered", calls: [{ callHash: "name-hash", label: NAME_LABEL, answer }] } });

const createRun = checkResults => ({ resultsFile: { version: 5, checkResults }, answerFormByCallHashMap: new Map([["name-hash", NAME_FORM]]) });

const createRunOfTheName = answers => createRun([createResult("fail", createNameStep({ answers }))]);

test("shouldFindNoFlipWhenAll3RunsGiveTheSameStates", () => {
  const run = createRun([createResult("pass")]);

  const measure = measureFlips([run, run, run]);

  assert.deepEqual(measure.flips, []);
  assert.deepEqual(measure.stepFlips, []);
  assert.equal(measure.pairCount, 1);
});

test("shouldFlipAPairWhenItPassesIn1RunAndFailsInAnother", () => {
  const passing = createRun([createResult("pass")]);
  const failing = createRun([createResult("fail")]);

  const measure = measureFlips([passing, failing, passing]);

  assert.deepEqual(measure.flips, [{ checkId: "UP/detailsAmongParts", abstractionId: "design:/order", states: ["pass", "fail", "pass"] }]);
});

test("shouldFlipAPairWhenOnly1RunHoldsAQuestionBesideTheFinding", () => {
  const withAQuestion = createRun([createResult("fail", {}, [{ state: "fail" }, { state: "to consider" }])]);
  const failing = createRun([createResult("fail")]);

  const measure = measureFlips([withAQuestion, failing, failing]);

  assert.deepEqual(measure.flips[0].states, ["fail + to consider", "fail", "fail"]);
});

test("shouldFlipAPairAsAbsentWhen1RunHoldsNoRowOfIt", () => {
  const passing = createRun([createResult("pass")]);

  const measure = measureFlips([passing, createRun([]), passing]);

  assert.deepEqual(measure.flips[0].states, ["pass", "absent", "pass"]);
});

test("shouldFlipAClosedFieldOfAStepWhenTheStateStaysTheSame", () => {
  const first = createRunOfTheName([{ members: [1, 2], nameIs: "a store", isName: false }]);
  const second = createRunOfTheName([{ members: [1, 2], nameIs: "a store", isName: true }]);

  const measure = measureFlips([first, second, first]);

  assert.deepEqual(measure.flips, []);
  assert.deepEqual(measure.stepFlips, [{ checkId: "UP/detailsAmongParts", abstractionId: "design:/order", field: `${NAME_LABEL} answers.isName`, values: ["[false]", "[true]", "[false]"] }]);
});

test("shouldNotFlipWhenOnlyTheTextAndTheOrderOfTheMembersDiffer", () => {
  const first = createRunOfTheName([{ members: [1, 2], nameIs: "a store", isName: false }]);
  const second = createRunOfTheName([{ members: [2, 1], nameIs: "the store", isName: false }]);

  assert.deepEqual(measureFlips([first, second, first]).stepFlips, []);
});

test("shouldWriteTheFlipsAndTheStepFlipsUnderTheirCheck", () => {
  const passing = createRun([createResult("pass")]);
  const failing = createRun([createResult("fail")]);

  const report = formatFlipReport("orders-case", measureFlips([passing, failing, passing]));

  assert.match(report, /check UP\/detailsAmongParts: 1 flips, 0 step flips/);
  assert.match(report, /flip design:\/order: pass \/ fail \/ pass/);
  assert.match(formatFlipReport("orders-case", measureFlips([passing, passing, passing])), /0 flips, 0 step flips/);
});

test("shouldFlipAPairWhenItIsToConsiderIn1RunAndFailsInAnother", () => {
  const asking = createRun([createResult("to consider")]);
  const failing = createRun([createResult("fail")]);

  const measure = measureFlips([asking, failing, asking]);

  assert.deepEqual(measure.flips, [{ checkId: "UP/detailsAmongParts", abstractionId: "design:/order", states: ["to consider", "fail", "to consider"] }]);
});
