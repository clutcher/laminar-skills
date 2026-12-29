import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { ASK_SCRIPTS_FOLDER, ASK_WORKFLOW_FILE, createPlanFilter } from "./planFixture.mjs";

const { listPendingCalls, saveAnswers } = await import(path.join(ASK_SCRIPTS_FOLDER, "AnswerFolder.mjs"));
const {
  addUpStageCosts,
  estimateStageCosts,
  formatCostLine,
  estimateDollarsOfACall,
  STARTING_QUESTION_AVERAGES,
  MAXIMUM_ASKS_OF_A_CALL,
  MAXIMUM_CALLS_OF_A_STAGE,
} = await import(path.join(ASK_SCRIPTS_FOLDER, "CostPlan.mjs"));
const { estimateExtractionCost, STARTING_DOLLARS_OF_A_TEXT_CALL } = await import(path.join(ASK_SCRIPTS_FOLDER, "../document/abstractions/text/ExtractionCostEstimation.mjs"));
const { DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP, readPricesOfTheRequest } = await import(path.join(ASK_SCRIPTS_FOLDER, "TokenPrices.mjs"));

const createCallCounts = (stage, callCountByModelMap) => ({ stage, callCountByModelMap });

test("should price a request by the full id of its model when a transcript names it", () => {
  // when
  const prices = readPricesOfTheRequest({ model: "claude-sonnet-5-6", requestId: "request-1" });

  // then
  assert.deepEqual(prices, DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP.sonnet);
});

test("should stop and name the request when no price is known for its model", () => {
  // given
  const request = { model: "claude-sonnet-4-1", requestId: "request-1" };

  // when
  const readPrices = () => readPricesOfTheRequest(request);

  // then
  assert.throws(readPrices, /no price is known for the model "claude-sonnet-4-1" of the request request-1/);
});

const AVERAGES_OF_A_SONNET_CALL = Object.freeze({ newTokens: 4_620, outputTokens: 560, cacheReadTokens: 21_190 });

test("should price each stage by the model and the averages of each of its calls", () => {
  // given
  const callCounts = [createCallCounts(1, { haiku: 10 }), createCallCounts(2, { haiku: 2, sonnet: 1 })];

  // when
  const costs = estimateStageCosts(callCounts);

  // then
  const dollarsOfAHaikuCall = estimateDollarsOfACall("haiku", STARTING_QUESTION_AVERAGES);
  const dollarsOfASonnetCall = estimateDollarsOfACall("sonnet", AVERAGES_OF_A_SONNET_CALL);
  assert.deepEqual(costs.map(cost => [cost.stage, cost.calls, cost.model]), [[1, 10, "haiku"], [2, 3, "mixed"]]);
  assert.ok(Math.abs(costs[0].dollars - 10 * dollarsOfAHaikuCall) < 1e-9);
  assert.ok(Math.abs(costs[1].dollars - (2 * dollarsOfAHaikuCall + dollarsOfASonnetCall)) < 1e-9);
});

test("should price a question call at the Haiku prices of the starting averages", () => {
  // given
  const averages = STARTING_QUESTION_AVERAGES;

  // when
  const dollars = estimateDollarsOfACall("haiku", averages);

  // then
  assert.ok(Math.abs(dollars - ((1_750 - 620) * 0.125 + 620 * 0.5 + 1_740 * 0.01) / 1e6) < 1e-12);
});

test("should price the 386 question calls of a large document at 18 cents on Haiku", () => {
  // given
  const callCounts = [createCallCounts(1, { haiku: 386 })];

  // when
  const [cost] = estimateStageCosts(callCounts);

  // then
  assert.equal(cost.dollars.toFixed(2), "0.18");
});

test("should price each text stage of an extraction by its calls, also above the calls of 1 workflow", () => {
  // given
  const callsByStageMap = { "text-1": 4, "text-2": MAXIMUM_CALLS_OF_A_STAGE + 1 };

  // when
  const costs = estimateExtractionCost(callsByStageMap);

  // then
  assert.deepEqual(costs.map(cost => [cost.stage, cost.calls, cost.model]), [["text-1", 4, "haiku"], ["text-2", MAXIMUM_CALLS_OF_A_STAGE + 1, "haiku"]]);
  assert.ok(Math.abs(costs[0].dollars - 4 * STARTING_DOLLARS_OF_A_TEXT_CALL) < 1e-12);
});

test("should price a call on 1 sentence lower than a call on the text of a group", () => {
  // when
  const [costOfTheGroups, costOfTheSentences] = estimateExtractionCost({ "text-2": 100, "text-3": 100 });

  // then
  assert.deepEqual([costOfTheGroups.dollars.toFixed(3), costOfTheSentences.dollars.toFixed(3)], ["0.100", "0.023"]);
});

for (const [callCount, workflowCount] of [[MAXIMUM_CALLS_OF_A_STAGE + 1, 2], [1_200, 3]]) {
  test(`should plan a stage of ${callCount} calls and say that it runs in ${workflowCount} workflows`, () => {
    // given
    const costs = estimateStageCosts([createCallCounts(1, { haiku: callCount })]);

    // when
    const [line] = formatCostLine(costs, createPlanFilter({})).split("\n");

    // then
    assert.equal(costs[0].calls, callCount);
    assert.ok(line.endsWith(`, in ${workflowCount} workflows, 1 after the other`), line);
  });
}

test("should plan a stage whose calls and second asks reach the agents of 1 workflow exactly", () => {
  // given
  const callCounts = [createCallCounts(1, { haiku: MAXIMUM_CALLS_OF_A_STAGE })];

  // when
  const [cost] = estimateStageCosts(callCounts);

  // then
  assert.equal(cost.calls, 500);
});

test("should count as many asks of a call as the ask workflow makes", () => {
  // given
  const workflowText = fs.readFileSync(ASK_WORKFLOW_FILE, "utf8");

  // when
  const askAttempts = Number(workflowText.match(/const ASK_ATTEMPTS = (\d+)/)[1]);

  // then
  assert.equal(MAXIMUM_ASKS_OF_A_CALL, askAttempts);
});

test("should print a line for each stage, a total line and the filter only where 1 was passed", () => {
  // given
  const costs = estimateStageCosts([createCallCounts(1, { haiku: 10 }), createCallCounts(2, { haiku: 2 })]);

  // when
  const lines = formatCostLine(costs, createPlanFilter({})).split("\n");
  const filtered = formatCostLine(costs, createPlanFilter({ checkIds: ["PF/misleadingName"], idPrefixes: ["design:/order"] }));

  // then
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^stage 1: 10 calls on haiku, \$/);
  assert.match(lines[2], /^total: \$[0-9.]+, and at most \$[0-9.]+ where calls are asked again$/);
  assert.match(filtered, /filtered by --checks PF\/misleadingName --under design:\/order$/);
});

test("should plan the most calls as every agent that starts when each answer is missing or of a wrong form", () => {
  // given
  const call = { callHash: "1", answerForm: { leads: { type: "yesOrNo" } }, shownFields: {} };
  const runFolder = createTemporaryFolder("most-calls-");
  const { calls: plannedCalls, mostCalls, mostDollars, dollars } = addUpStageCosts(estimateStageCosts([createCallCounts(1, { haiku: 1 })]));

  // when
  let agentCount = 0;
  for (let calls = [call], askId = 1; calls.length > 0; calls = listPendingCalls(runFolder, [call]), askId += 1) {
    agentCount += calls.length * MAXIMUM_ASKS_OF_A_CALL;
    saveAnswers(runFolder, calls, { answers: [{ callHash: call.callHash, answer: { leads: "perhaps" } }] }, `ask-${askId}`);
  }

  // then
  assert.equal(plannedCalls, 1);
  assert.equal(mostCalls, agentCount);
  assert.equal(mostDollars, dollars * agentCount);
});

for (const [condition, model, pricedModel] of [
  ["a priced model that nobody measured", "opus", "opus"],
  ["a model that nobody knows", "shop-model", "opus"],
]) {
  test(`should count the calls of ${condition} with the dearest measured averages and say so`, () => {
    // given
    const callCounts = [createCallCounts(1, { [model]: 2 })];

    // when
    const stageCosts = estimateStageCosts(callCounts);

    // then
    assert.equal(stageCosts[0].dollars, 2 * estimateDollarsOfACall(pricedModel, AVERAGES_OF_A_SONNET_CALL));
    assert.ok(formatCostLine(stageCosts, createPlanFilter()).includes(`no averages are measured for ${model}: those calls are counted with the dearest measured averages`));
  });
}
