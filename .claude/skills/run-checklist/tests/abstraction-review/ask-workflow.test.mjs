import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runFakeWorkflow } from "../../scripts/fake-run/workflow-runtime.mjs";

const ASK_WORKFLOW_FILE = fileURLToPath(new URL("../../../../../plugins/laminar/workflows/abstraction-review-ask.js", import.meta.url));

const createCall = (agentName, model, effort) => ({ callHash: `hash-of-${agentName}`, label: `label of ${agentName}`, agentType: `laminar:${agentName}`, model, effort, message: "Read the file.", schema: { type: "object", properties: { holds: { type: "boolean" } } } });

const CALLS = [
  createCall("review-judge-simplicity-class", "sonnet", "high"),
  createCall("review-screen-presence", "sonnet", "low"),
  createCall("review-verifier", "opus", "medium"),
  createCall("abstraction-review-pf4-title-expectation", "haiku", "low"),
];

const giveAnAnswer = () => ({ holds: true });

const ask = (workflowArgs, answerTheCall = giveAnAnswer) => runFakeWorkflow(ASK_WORKFLOW_FILE, workflowArgs, { agentTypes: new Set(CALLS.map(({ agentType }) => agentType)), answerTheCall });

for (const { words, given, settings } of [
  { words: "with its own model and effort when the caller gives none", given: {}, settings: ["sonnet high", "sonnet low", "opus medium", "haiku low"] },
  { words: "with the model of its group when the caller names the word judge", given: { models: { judge: "opus" } }, settings: ["opus high", "sonnet low", "opus medium", "haiku low"] },
  { words: "with the effort of its role when the caller names the role and its group", given: { effort: { judge: "low", "judge-simplicity-class": "medium" } }, settings: ["sonnet medium", "sonnet low", "opus medium", "haiku low"] },
  { words: "with the model that the caller gives the verifier", given: { models: { verifier: "sonnet", screen: "haiku" } }, settings: ["sonnet high", "haiku low", "sonnet medium", "haiku low"] },
]) {
  test(`should ask each call ${words}`, async () => {
    // when
    const { agentCalls } = await ask({ calls: CALLS, ...given });

    // then
    assert.deepEqual(agentCalls.map(({ options: { model, effort } }) => `${model} ${effort}`), settings);
  });
}

test("should ask a call a second time when the first ask gives nothing", async () => {
  // given
  let askCount = 0;
  const answerTheSecondAsk = () => {
    askCount += 1;
    return askCount === 1 ? null : giveAnAnswer();
  };

  // when
  const { returned } = await ask({ calls: CALLS.slice(0, 1) }, answerTheSecondAsk);

  // then
  assert.equal(askCount, 2);
  assert.deepEqual(returned.answers, [{ callHash: CALLS[0].callHash, answer: { holds: true } }]);
});

test("should return a call with no answer when each of its 2 asks gives nothing, so the script knows that it died", async () => {
  // when
  const { returned, agentCalls } = await ask({ calls: CALLS }, (_, { label }) => (label === CALLS[1].label ? null : giveAnAnswer()));

  // then
  assert.equal(agentCalls.length, CALLS.length + 1);
  assert.deepEqual(returned.answers.map(({ callHash }) => callHash), CALLS.map(({ callHash }) => callHash));
  assert.deepEqual(returned.answers.filter(({ answer }) => answer === null), [{ callHash: CALLS[1].callHash, answer: null }]);
});

test("should start no agent and say why when it gets no stage file and no call", async () => {
  // when
  const { returned, agentCalls } = await ask({});

  // then
  assert.equal(agentCalls.length, 0);
  assert.match(returned.stopped, /it needs stageFiles/);
});
