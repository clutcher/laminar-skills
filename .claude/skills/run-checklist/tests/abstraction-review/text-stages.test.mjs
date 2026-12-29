import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { CHEESE_SHOP_LINES, answerTheOpenStage, createGroupsOfTheLines, createPlainAnswer, createQuestionsWithFakeAgents, readAskOfTheCall } from "./textFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { countCallsOfTheTextStages, openNextTextStage, readTextReadings, saveTextAnswers } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextStageStep.mjs"));

const NO_ANSWERS = Object.freeze({ answers: [] });

function createRunFolder(textGroups) {
  const runFolder = createTemporaryFolder("text-stages-");
  fs.writeFileSync(path.join(runFolder, "outline.json"), JSON.stringify({ textGroups, blockReadings: [] }));
  return runFolder;
}

test("should open stage 1, then stage 2, then no stage when each call is answered and no sentence is called a rule", () => {
  // given
  const runFolder = createRunFolder(createGroupsOfTheLines(CHEESE_SHOP_LINES));
  const questions = createQuestionsWithFakeAgents();

  // when
  const first = openNextTextStage(runFolder, { questions });
  answerTheOpenStage(runFolder);
  const second = openNextTextStage(runFolder, { questions });
  answerTheOpenStage(runFolder);
  const third = openNextTextStage(runFolder, { questions });

  // then
  assert.deepEqual([first.stage, first.callCount, first.workflowCall.files], [1, 3, ["stages/text-1.1.workflow.js"]]);
  assert.deepEqual([second.stage, second.callCount, second.workflowCall.files], [2, 2, ["stages/text-2.1.workflow.js"]]);
  assert.equal(third, undefined);
  assert.deepEqual(readTextReadings(runFolder, { questions }).readings.flatMap(reading => reading.unread), []);
});

test("should open a third stage with 1 call for each sentence that stage 2 calls a rule", () => {
  // given
  const runFolder = createRunFolder(createGroupsOfTheLines(CHEESE_SHOP_LINES));
  const questions = createQuestionsWithFakeAgents();
  const callEachSentenceARule = call =>
    readAskOfTheCall(call) === "EA4-which-rules-are-stated" ? { sentences: call.shownFields.sentences.map(({ number }) => ({ number, rule: "states" })) } : createPlainAnswer(call);

  // when
  openNextTextStage(runFolder, { questions });
  answerTheOpenStage(runFolder);
  openNextTextStage(runFolder, { questions });
  answerTheOpenStage(runFolder, callEachSentenceARule);
  const third = openNextTextStage(runFolder, { questions });
  answerTheOpenStage(runFolder, () => ({ rule: "states" }));
  const last = openNextTextStage(runFolder, { questions });

  // then
  const rules = readTextReadings(runFolder, { questions }).readings.flatMap(reading => reading.abstractions).filter(({ decision }) => decision !== undefined);
  assert.deepEqual([third.stage, third.callCount, third.workflowCall.files], [3, 6, ["stages/text-3.1.workflow.js"]]);
  assert.equal(last, undefined);
  assert.equal(rules.length, 6);
});

test("should ask which things are described only about the names that no table, no list and no heading holds", () => {
  // given
  const lines = ["# Observatory", "", "The star map shows the planets above the Dome. A visitor of the Observatory reads it.", "", "| Room | Use |", "|---|---|", "| Dome | holds the telescope |"];
  const runFolder = createRunFolder(createGroupsOfTheLines(lines));
  const questions = createQuestionsWithFakeAgents();
  const columns = [{ number: 1, holds: "name" }, { number: 2, holds: "text" }];
  const names = [{ sentence: 1, name: "star map" }, { sentence: 1, name: "Dome" }, { sentence: 2, name: "visitor" }, { sentence: 2, name: "Observatory" }];
  const answerByAskMap = new Map([["EA1-what-each-column-holds", { columns }], ["EA3-which-things-are-named", { names }]]);

  // when
  openNextTextStage(runFolder, { questions });
  answerTheOpenStage(runFolder, call => answerByAskMap.get(readAskOfTheCall(call)) ?? createPlainAnswer(call));
  openNextTextStage(runFolder, { questions });

  // then
  const { calls } = JSON.parse(fs.readFileSync(path.join(runFolder, "extraction", "open-stage.json"), "utf8"));
  const describedCall = calls.find(call => readAskOfTheCall(call) === "EA7-which-things-are-described");
  assert.deepEqual(describedCall.shownFields.names, [{ number: 1, name: "star map" }, { number: 2, name: "visitor" }]);
});

test("should ask a missing answer 1 time again and then go on to stage 2", () => {
  // given
  const runFolder = createRunFolder(createGroupsOfTheLines(CHEESE_SHOP_LINES));
  const questions = createQuestionsWithFakeAgents();

  // when
  openNextTextStage(runFolder, { questions });
  saveTextAnswers(runFolder, NO_ANSWERS);
  const askedAgain = openNextTextStage(runFolder, { questions });
  saveTextAnswers(runFolder, NO_ANSWERS);
  const next = openNextTextStage(runFolder, { questions });

  // then
  assert.deepEqual([askedAgain.stage, askedAgain.callCount], [1, 3]);
  assert.equal(next.stage, 2);
});

test("should say that a return already paid for is accepted after the reopen when the open stage holds calls of the former form", () => {
  // given
  const runFolder = createRunFolder(createGroupsOfTheLines(CHEESE_SHOP_LINES));
  openNextTextStage(runFolder, { questions: createQuestionsWithFakeAgents() });
  const openStagePath = path.join(runFolder, "extraction", "open-stage.json");
  const openStage = JSON.parse(fs.readFileSync(openStagePath, "utf8"));
  const formerCalls = openStage.calls.map(({ shownFields, ...call }) => ({ ...call, fields: shownFields }));
  fs.writeFileSync(openStagePath, JSON.stringify({ ...openStage, calls: formerCalls }));

  // when
  const save = () => saveTextAnswers(runFolder, NO_ANSWERS);

  // then
  assert.throws(save, /a return that is already paid for is accepted after the reopen/);
});

test("should open at most 500 calls when a stage has more", () => {
  // given
  const groups = Array.from({ length: 501 }, (_, index) => ({
    number: index + 1,
    fromLine: index + 1,
    toLine: index + 1,
    headingPath: "Stock",
    sectionStarts: [],
    headings: [],
    paragraphSentences: [{ text: `Cheese ${index + 1} is stored.`, fromLine: index + 1, toLine: index + 1 }],
    lists: [],
    tables: [],
  }));

  // when
  const opened = openNextTextStage(createRunFolder(groups), { questions: createQuestionsWithFakeAgents() });

  // then
  assert.equal(opened.callCount, 500);
});

test("should count the calls of stage 1 and an upper number of calls of stages 2 and 3", () => {
  // given
  const outlineJson = { textGroups: createGroupsOfTheLines(CHEESE_SHOP_LINES), blockReadings: [] };

  // when
  const callCounts = countCallsOfTheTextStages(outlineJson);

  // then
  assert.deepEqual(callCounts, { "text-1": 3, "text-2": 4, "text-3": 7 });
});
