import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ASK_SCRIPTS_FOLDER } from "./askFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { approveThePlan, readOpenStage, saveReturnOfTheOpenStage } = await import(path.join(ASK_SCRIPTS_FOLDER, "../cli/OpenStage.mjs"));
const { findAnswer } = await import(path.join(ASK_SCRIPTS_FOLDER, "AnswerFolder.mjs"));
const { readRunPlan } = await import(path.join(ASK_SCRIPTS_FOLDER, "../cli/RunPlan.mjs"));

const APPROVED_PLAN = Object.freeze({ version: 2, planHash: "bakery-plan" });

const createCall = number => ({
  callHash: `bread-${number}`, label: `PF1 bread ${number}`, agentType: "laminar:abstraction-review-pf1-what-the-name-predicts", model: "haiku", effort: "low",
  message: `Name: Bread ${number}`, createSchema: () => ({ type: "object" }), answerForm: { fresh: { type: "yesOrNo" } }, shownFields: {},
});

function createBakeryRun(callCount) {
  const runFolder = createTemporaryFolder("several-workflows-");
  const calls = Array.from({ length: callCount }, (_, index) => createCall(index + 1));
  const plannedRun = {
    listStages: () => [1],
    listStagesAfter: () => [],
    createCalls: () => calls,
    createCallsWithNoAnswer: () => calls.filter(call => findAnswer(runFolder, call.callHash) === undefined),
  };
  return { runFolder, plannedRun, openStage: approveThePlan(runFolder, APPROVED_PLAN, plannedRun) };
}

const listOpenCallHashes = runFolder => readRunPlan(runFolder).openStage?.callHashes ?? [];

function returnAnswers(runFolder, plannedRun, callHashes) {
  const returnFile = path.join(createTemporaryFolder("return-"), "task.output");
  fs.writeFileSync(returnFile, JSON.stringify({ answers: callHashes.map(callHash => ({ callHash, answer: { fresh: true } })) }));
  return saveReturnOfTheOpenStage(runFolder, readRunPlan(runFolder), plannedRun, returnFile).openStage;
}

function askEveryWorkflow(runFolder, plannedRun, listAnsweredHashes = callHashes => callHashes) {
  const askedHashesOfTheWorkflows = [];
  while (listOpenCallHashes(runFolder).length > 0) {
    const callHashes = listOpenCallHashes(runFolder);
    askedHashesOfTheWorkflows.push(callHashes);
    returnAnswers(runFolder, plannedRun, listAnsweredHashes(callHashes, askedHashesOfTheWorkflows.length));
  }
  return askedHashesOfTheWorkflows;
}

for (const [callCount, callCountsOfTheWorkflows] of [[501, [500, 1]], [1_200, [500, 500, 200]]]) {
  test(`should ask a stage of ${callCount} calls in ${callCountsOfTheWorkflows.length} workflows, each call 1 time`, () => {
    // given
    const { runFolder, plannedRun } = createBakeryRun(callCount);

    // when
    const askedHashesOfTheWorkflows = askEveryWorkflow(runFolder, plannedRun);

    // then
    assert.deepEqual(askedHashesOfTheWorkflows.map(callHashes => callHashes.length), callCountsOfTheWorkflows);
    assert.equal(new Set(askedHashesOfTheWorkflows.flat()).size, callCount);
  });
}

test("should name the same calls again when a workflow ended with no return", () => {
  // given
  const { runFolder, openStage } = createBakeryRun(501);

  // when
  const namedAgain = readOpenStage(runFolder, readRunPlan(runFolder));

  // then
  assert.deepEqual([namedAgain.stage, namedAgain.callCount], [openStage.stage, openStage.callCount]);
});

test("should ask no answered call again when a workflow was killed midway", () => {
  // given
  const { runFolder, plannedRun } = createBakeryRun(1_200);
  const answeredHashes = listOpenCallHashes(runFolder).slice(0, 300);

  // when
  returnAnswers(runFolder, plannedRun, answeredHashes);

  // then
  const openHashes = listOpenCallHashes(runFolder);
  assert.equal(openHashes.length, 500);
  assert.deepEqual(openHashes.filter(callHash => answeredHashes.includes(callHash)), []);
  assert.ok(openHashes.includes("bread-301"));
});

test("should ask a call 2 times and go on when it returns no answer", () => {
  // given
  const { runFolder, plannedRun } = createBakeryRun(501);

  // when
  const askedHashesOfTheWorkflows = askEveryWorkflow(runFolder, plannedRun, callHashes => callHashes.filter(callHash => callHash !== "bread-7"));

  // then
  assert.equal(askedHashesOfTheWorkflows.flat().filter(callHash => callHash === "bread-7").length, 2);
  assert.equal(askedHashesOfTheWorkflows.length, 2);
});
