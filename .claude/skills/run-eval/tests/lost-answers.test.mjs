import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createTemporaryFolder } from "../../run-checklist/tests/review-scripts/temporary-folders.mjs";
import { createSendings } from "../../../../plugins/laminar/skills/review/scripts/ask/Sendings.mjs";
import { writeStageFile } from "../../../../plugins/laminar/skills/review/scripts/ask/StageFiles.mjs";
import { findAnswersOfTheStage } from "../scripts/headless/LostAnswers.mjs";
import { readOpenStage, selectAnswersOfTheStage } from "../scripts/headless/SharedStage.mjs";

const createCall = (callHash, batch) => ({ callHash, label: callHash, agentType: "a", model: "m", effort: "low", message: callHash, batch, createSchema: () => ({}) });

const PAIR = { key: "pair", size: 2, writeSending: parts => parts.join("\n") };

// The stage asks 1 call alone and 2 calls in 1 sending.
function createRunWithAnswersOf(answeredHashes) {
  const runFolder = createTemporaryFolder("open-stage-");
  const sendings = createSendings([createCall("alone"), createCall("first", PAIR), createCall("second", PAIR)]);
  writeStageFile(runFolder, 1, sendings);
  fs.writeFileSync(path.join(runFolder, "plan.json"), JSON.stringify({ openStage: { stage: 1, callHashes: ["alone", "first", "second"] } }));
  fs.mkdirSync(path.join(runFolder, "answers"));
  for (const callHash of answeredHashes) fs.writeFileSync(path.join(runFolder, "answers", `${callHash}.json`), JSON.stringify({ answer: {} }));
  return { runFolder, joinedHash: sendings[1].callHash };
}

test("should leave out a sending when each of its calls has an answer", () => {
  // given
  const { runFolder } = createRunWithAnswersOf(["first", "second"]);

  // when
  const { sendings } = readOpenStage(runFolder);

  // then
  assert.deepEqual(sendings.map(({ label }) => label), ["alone"]);
});

test("should keep a sending when only 1 of its calls has an answer", () => {
  // given
  const { runFolder } = createRunWithAnswersOf(["alone", "first"]);

  // when
  const { sendings } = readOpenStage(runFolder);

  // then
  assert.deepEqual(sendings.map(({ label }) => label), ["first and 1 more"]);
});

test("should take the answer of a sending that asks several calls when a lost return holds it", () => {
  // given
  const { runFolder, joinedHash } = createRunWithAnswersOf([]);
  const answers = [{ callHash: joinedHash, answer: {} }, { callHash: "of another run", answer: {} }];

  // when
  const taken = selectAnswersOfTheStage(answers, readOpenStage(runFolder));

  // then
  assert.deepEqual(taken.map(({ callHash }) => callHash), [joinedHash]);
});

const writeOutput = (folder, fileName, answers) => fs.writeFileSync(path.join(folder, fileName), JSON.stringify({ result: { answers } }));

test("should take the answer of a call when another output of the session says that the call died", () => {
  // given
  const { runFolder } = createRunWithAnswersOf(["first", "second"]);
  const temporaryFolder = createTemporaryFolder("outputs-of-a-session-");
  writeOutput(temporaryFolder, "1.output", [{ callHash: "alone", answer: { word: "paid" } }]);
  writeOutput(temporaryFolder, "2.output", [{ callHash: "alone", answer: null }]);

  // when
  const answers = findAnswersOfTheStage(temporaryFolder, readOpenStage(runFolder));

  // then
  assert.deepEqual(answers, [{ callHash: "alone", answer: { word: "paid" } }]);
});

test("should find no lost answer when the only output says that the call died", () => {
  // given
  const { runFolder } = createRunWithAnswersOf(["first", "second"]);
  const temporaryFolder = createTemporaryFolder("outputs-of-a-session-");
  writeOutput(temporaryFolder, "1.output", [{ callHash: "alone", answer: null }]);

  // when
  const answers = findAnswersOfTheStage(temporaryFolder, readOpenStage(runFolder));

  // then
  assert.deepEqual(answers, []);
});
