import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstractionsFile, createPlace, createStatedText, withTheEnrichments } from "./abstractionsFixture.mjs";
import { createRule } from "./matchFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createAnswerBook, readShippedChecks } from "./planFixture.mjs";
import { createComparison } from "./resultsFixture.mjs";
import { createTextsThatCheckARule } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/TextsThatCheckARule.mjs";

const { createCallsOfTheStage, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");
const { findProblemsOfTheAnswer } = await import(path.join(ASK_SCRIPTS_FOLDER, "../checks/AnswerForm.mjs"));

const DECISION_IN_SEVERAL_PLACES = (await readShippedChecks()).find(check => check.id === "IM/decisionInSeveralPlaces");

const FERRY_ID = "design:/ferry-times";

const createHarborFile = () => withTheEnrichments(
  createAbstractionsFile([
    createRule(FERRY_ID, "Ferry times", 3, "the ferry leaves at 9:00"),
    createRule("design:/harbor-board", "Harbor board", 5, "the ferry leaves at 10:00"),
    createRule("design:/ticket-desk", "Ticket desk", 7, "passengers board at 9:00 sharp"),
  ]),
  createTextsThatCheckARule([createStatedText("a guest at 9:30 waits for the next ferry", createPlace(9)), createStatedText("a guest at 9:15 still boards", createPlace(10))]),
);

function createAnswerOfTheFerry(call) {
  if (call.label.startsWith("IM1 ")) return { samePoint: [1, 2] };
  if (call.label.startsWith("IM2 ")) return { differing: [2] };
  const [contradicting, repeating] = [createComparison([1], "contradicts"), createComparison([2], "repeats")];
  return { ...contradicting, places: [...contradicting.places, ...repeating.places] };
}

function createCallsOfTheFerry(lastStage) {
  const { pairs } = matchChecksToAbstractions(createHarborFile(), [DECISION_IN_SEVERAL_PLACES], []);
  const book = createAnswerBook();
  for (let stage = 1; stage < lastStage; stage += 1) {
    book.answerTheCalls(createCallsOfTheStage(pairs, book.findAnswerByHash, stage).filter(call => call.shownFields.abstractionId === FERRY_ID), createAnswerOfTheFerry);
  }
  return createCallsOfTheStage(pairs, book.findAnswerByHash, lastStage);
}

const findCallOfTheQuestion = (calls, questionId) => calls.find(call => call.label === `${questionId} ${FERRY_ID}`);

for (const [stepName, questionId, stage, shownLines] of [
  ["whetherBothCanHold", "IM6", 3, "Other decisions:\nHeading path: Delivery Service\n1. Harbor board | decision: the ferry leaves at 10:00\n"],
  ["whoDecidesIt", "IM7", 3, "Other decisions:\nHeading path: Delivery Service\n2. Ticket desk | decision: passengers board at 9:00 sharp\n"],
  ["whatItGivesForEachTest", "IM4", 2, "Checking texts:\nHeading path: Delivery Service\n2. a guest at 9:15 still boards\n"],
]) {
  test(`should show ${stepName} only its lines, each under its own number and its heading path`, () => {
    // when
    const { message } = findCallOfTheQuestion(createCallsOfTheFerry(stage), questionId);

    // then
    assert.ok(message.endsWith(shownLines), message);
  });
}

test("should show whatItTells the decision alone", () => {
  // when
  const { message } = findCallOfTheQuestion(createCallsOfTheFerry(3), "IM5");

  // then
  assert.equal(message, "Heading path: Delivery Service\nPath: Ferry times\nDecision: the ferry leaves at 9:00\n");
});

test("should refuse the number of an other decision that the message leaves out", () => {
  // given
  const { answerForm, shownFields: fields } = findCallOfTheQuestion(createCallsOfTheFerry(3), "IM6");

  // when
  const problems = findProblemsOfTheAnswer(answerForm, { places: [{ place: 2, moment: "each morning", canBothHold: true }] }, fields);

  // then
  assert.deepEqual(problems, [
    '"answer.places[0].place" is 2, which is no number of "otherDecisions"',
    '"answer.places" holds the number 1 of "otherDecisions" 0 times under "place", and it takes it once',
  ]);
});
