import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstractionsFile, createPlace, createStatedText } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createAnswerBook, readShippedChecks } from "./planFixture.mjs";
import { createRunFolder, findResult, answerTheStages, readReport, writeResults } from "./resultsFixture.mjs";

const { StepState, createCallsOfTheStage, listStepsOfThePair, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");
const { createAnswerWithoutTheItemsTooMany, findProblemsOfTheAnswer } = await import(path.join(ASK_SCRIPTS_FOLDER, "../checks/AnswerForm.mjs"));
const { CheckDeclarationStop } = await import(path.join(ASK_SCRIPTS_FOLDER, "../checks/CheckDeclarationStop.mjs"));

const MISLEADING_NAME = (await readShippedChecks()).find(check => check.id === "PF/misleadingName");

const TOWER_ID = "design:/clock-tower";

const TOWER_LINES = Object.freeze(["## Clock tower", "", "Shows the time to the market.", "Sells the tickets of the ferry.", "Rings at noon. Stores the boats in winter."]);

const createTower = () => ({
  id: TOWER_ID,
  name: "Clock tower",
  namePlace: createPlace(1),
  visiblePart: createStatedText(TOWER_LINES[2], createPlace(3)),
  furtherStatements: [
    createStatedText(TOWER_LINES[3], createPlace(4)),
    createStatedText("Rings at noon.", createPlace(5)),
  ],
  limits: [createStatedText("Stores the boats in winter.", createPlace(5))],
  places: [createPlace(1)],
});

const createVerdicts = verdictByNumberMap => ({ verdicts: Object.entries(verdictByNumberMap).map(([number, verdict]) => ({ number: Number(number), verdict })) });

const createAnswerOfTheTower = (verdictByNumberMap, misleadingByNumberMap) => call => {
  if (call.label.startsWith("PF1 ")) return { prediction: "A tower that shows the time." };
  if (call.label.startsWith("PF2 ")) return createVerdicts(verdictByNumberMap);
  if (call.label.startsWith("PF3 ")) return createVerdicts(misleadingByNumberMap);
  return { leads: true };
};

const WRONG_AT_2_AND_4 = Object.freeze({ 1: "expected", 2: "wrong", 3: "new", 4: "wrong" });

function answerTheFirst2Stages(check, verdictByNumberMap) {
  const { pairs } = matchChecksToAbstractions(createAbstractionsFile([createTower()]), [check], []);
  const book = createAnswerBook();
  for (const stage of [1, 2]) {
    book.answerTheCalls(createCallsOfTheStage(pairs, book.findAnswerByHash, stage), createAnswerOfTheTower(verdictByNumberMap));
  }
  return { pairs, findAnswerByHash: book.findAnswerByHash };
}

function createCallsOfTheThirdStage(check, verdictByNumberMap) {
  const { pairs, findAnswerByHash } = answerTheFirst2Stages(check, verdictByNumberMap);
  return createCallsOfTheStage(pairs, findAnswerByHash, 3);
}

test("should show the second look only the wrong statements, under their own numbers and with no word of the earlier answers", () => {
  // when
  const calls = createCallsOfTheThirdStage(MISLEADING_NAME, WRONG_AT_2_AND_4);

  // then
  assert.deepEqual(calls.map(call => call.label), [`PF3 ${TOWER_ID}`]);
  assert.equal(calls[0].message, "Name: Clock tower\nStatements:\n2. Sells the tickets of the ferry.\n4. Stores the boats in winter.\n");
});

test("should keep the answers that the condition read when no statement is wrong", () => {
  // given
  const verdictByNumberMap = { 1: "expected", 2: "new", 3: "new", 4: "new" };
  const { pairs, findAnswerByHash } = answerTheFirst2Stages(MISLEADING_NAME, verdictByNumberMap);

  // when
  const secondLook = listStepsOfThePair(pairs[0], findAnswerByHash).get("whetherTheNameMisleads");

  // then
  assert.equal(secondLook.state, StepState.NOT_ASKED);
  assert.deepEqual(secondLook.answersRead, { whatEachStatementDoes: createVerdicts(verdictByNumberMap) });
});

test("should accept the numbers that stand in the message and refuse the number of a statement that it leaves out", () => {
  // given
  const [{ answerForm, shownFields: fields }] = createCallsOfTheThirdStage(MISLEADING_NAME, WRONG_AT_2_AND_4);

  // when
  const problemsOfTheShownNumbers = findProblemsOfTheAnswer(answerForm, createVerdicts({ 2: "misleads", 4: "fits" }), fields);
  const problemsOfNumbersFrom1 = findProblemsOfTheAnswer(answerForm, createVerdicts({ 1: "misleads", 2: "fits" }), fields);

  // then
  assert.deepEqual(problemsOfTheShownNumbers, []);
  assert.ok(problemsOfNumbersFrom1.includes('"answer.verdicts[0].number" is 1, which is no number of "statements"'), problemsOfNumbersFrom1.join("; "));
});

test("should leave out the 1 verdict on a statement that the message does not show", () => {
  // given
  const [{ answerForm, shownFields: fields }] = createCallsOfTheThirdStage(MISLEADING_NAME, WRONG_AT_2_AND_4);

  // when
  const answer = createAnswerWithoutTheItemsTooMany(answerForm, createVerdicts({ 1: "fits", 2: "misleads", 4: "fits" }), fields);

  // then
  assert.deepEqual(answer, createVerdicts({ 2: "misleads", 4: "fits" }));
});

const createCheckThatShows = shownStatements => ({
  ...MISLEADING_NAME,
  steps: { ...MISLEADING_NAME.steps, whetherTheNameMisleads: { ...MISLEADING_NAME.steps.whetherTheNameMisleads, shownStatements } },
});

for (const [fault, shownNumbers] of [["no list", undefined], ["no number", []], ["a number that no statement has", [2, 9]]]) {
  test(`should stop with the file, the key and the abstraction when shownStatements returns ${fault}`, () => {
    // given
    const check = createCheckThatShows(() => shownNumbers);

    // when
    const createCalls = () => createCallsOfTheThirdStage(check, WRONG_AT_2_AND_4);

    // then
    assert.throws(createCalls, error => error instanceof CheckDeclarationStop && ["PF.mjs", "steps.whetherTheNameMisleads.shownStatements", TOWER_ID].every(words => error.message.includes(words)));
  });
}

test("should report only the statement that the second look confirms when another wrong statement stands on the same line", () => {
  // given
  const run = createRunFolder({ abstractionsFile: createAbstractionsFile([createTower()]), documentLines: TOWER_LINES }, [MISLEADING_NAME]);
  answerTheStages(run, createAnswerOfTheTower({ 1: "expected", 2: "new", 3: "wrong", 4: "wrong" }, { 3: "fits", 4: "misleads" }));

  // when
  const result = findResult(writeResults(run), "PF/misleadingName", TOWER_ID);
  const report = readReport(run.runFolder);

  // then
  assert.equal(result.findings[0].claim, "A reader of Clock tower expects: A tower that shows the time. The source states: Stores the boats in winter.");
  assert.ok(report.includes("Stores the boats in winter."), report);
  assert.ok(!report.includes("Rings at noon."), report);
});

test("should pass when the second look says that every wrong statement fits the name", () => {
  // given
  const run = createRunFolder({ abstractionsFile: createAbstractionsFile([createTower()]), documentLines: TOWER_LINES }, [MISLEADING_NAME]);
  answerTheStages(run, createAnswerOfTheTower(WRONG_AT_2_AND_4, { 2: "fits", 4: "fits" }));

  // when
  const result = findResult(writeResults(run), "PF/misleadingName", TOWER_ID);

  // then
  assert.equal(result.state, "pass");
});
