import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { ASK_SCRIPTS_FOLDER } from "./askFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { findAnswer, saveAnswers } = await import(path.join(ASK_SCRIPTS_FOLDER, "AnswerFolder.mjs"));

const VERDICTS_FORM = {
  verdicts: {
    type: "list",
    eachOnce: { field: "number", of: "statements" },
    item: { number: { type: "number", of: "statements" }, verdict: { type: "oneOf", values: ["expected", "wrong"] } },
  },
};

const CALL = { callHash: "a1", answerForm: VERDICTS_FORM, shownFields: { statements: [{ number: 1 }, { number: 2 }] } };

const createVerdicts = (...numbers) => numbers.map(number => ({ number, verdict: "wrong" }));

function saveTheVerdicts(verdicts) {
  const runFolder = createTemporaryFolder("answers-run-");
  const { refusedCallHashes } = saveAnswers(runFolder, [CALL], { answers: [{ callHash: "a1", answer: { verdicts } }] }, "first ask");
  return { answer: findAnswer(runFolder, "a1"), refusedCallHashes };
}

test("should keep the verdicts of the asked numbers when 1 verdict has a number that is not asked", () => {
  assert.deepEqual(saveTheVerdicts(createVerdicts(1, 5, 2)), { answer: { verdicts: createVerdicts(1, 2) }, refusedCallHashes: [] });
});

test("should keep only the verdicts of the asked numbers when several verdicts have a number that is not asked", () => {
  assert.deepEqual(saveTheVerdicts(createVerdicts(3, 1, 4, 2, 5)), { answer: { verdicts: createVerdicts(1, 2) }, refusedCallHashes: [] });
});

const REFUSED_VERDICTS = [
  ["1 asked number has 2 verdicts", createVerdicts(1, 2, 2)],
  ["1 asked number has no verdict", createVerdicts(1, 5)],
  ["1 asked number has no verdict and several others have 1", createVerdicts(1, 3, 4, 5)],
  ["1 of 2 verdicts too many has another fault", [...createVerdicts(1, 2, 5), { number: 6, verdict: "maybe" }]],
  ["the verdict too many has another fault", [...createVerdicts(1, 2), { number: 5, verdict: "maybe" }]],
  ["the item too many is no object", [...createVerdicts(1, 2), null]],
];

for (const [fault, verdicts] of REFUSED_VERDICTS) {
  test(`should refuse the answer when ${fault}`, () => {
    assert.deepEqual(saveTheVerdicts(verdicts).refusedCallHashes, ["a1"]);
  });
}
