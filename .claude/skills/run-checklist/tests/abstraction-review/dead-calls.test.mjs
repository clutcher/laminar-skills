import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { AGENT_OF_THE_PLUGIN, approveTheRun, createClassRecords, createTargetsRun, planTheRun, readResults, readSentCalls, returnTheAnswers, WORD_SCHEMA, writeCheck, writeCheckScript } from "./targetsRunFixture.mjs";

const step = (name, number, extra = "") => `${name}: { ask: "PF9${number}-${name}", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, ${extra} writeMessage: (fields, answers, given) => "${name} of " + given.target.ids[0] + (answers.screen === undefined ? "" : " after " + answers.screen.word) },`;

const createRun = (classCount, steps) => createTargetsRun({
  abstractions: createClassRecords(classCount),
  scripts: { "PF.mjs": writeCheckScript({ checks: writeCheck("judge", { targets: `file => file.listAbstractionsAndDecisions().map(({ id }) => ({ ids: [id] }))`, steps }) }) },
});

const WORD = Object.freeze({ word: "w" });

const DIED = null;

const NOT_IN_THE_RETURN = undefined;

const readMessages = calls => calls.map(({ message }) => message);

const answersOnly = (...words) => ({ message }) => (words.some(word => message.includes(word)) ? WORD : DIED);

// Runs every open stage and gives the messages that went out.
async function askUntilDone(run, opened, createAnswer) {
  const sent = [];
  for (let next = opened; !next.result.done;) {
    const calls = readSentCalls(next);
    sent.push(...readMessages(calls));
    next = await returnTheAnswers(run, calls, createAnswer);
  }
  return sent;
}

async function planAndAsk(run, createAnswer) {
  await planTheRun(run);
  return askUntilDone(run, await approveTheRun(run), createAnswer);
}

test("should ask only the dead calls after a new plan, and keep each answer that is paid", async () => {
  // given
  const run = createRun(3, step("judge", 0));
  await planAndAsk(run, answersOnly("A1"));

  // when
  const { result } = await planTheRun(run);
  const askedAgain = await askUntilDone(run, await approveTheRun(run), () => WORD);

  // then
  assert.equal(result.approved, false);
  assert.deepEqual(askedAgain, ["judge of A2", "judge of A3"]);
  assert.ok((await readResults(run)).checkResults.every(({ state }) => state === "pass"));
});

test("should ask nothing and keep the approval after a new plan of a run that has every answer", async () => {
  // given
  const run = createRun(2, step("judge", 0));
  await planAndAsk(run, () => WORD);

  // when
  const { result } = await planTheRun(run);
  const next = await approveTheRun(run);

  // then
  assert.equal(result.approved, true);
  assert.equal(next.result.done, true);
});

test("should ask nothing more when the plan was not made again", async () => {
  // given
  const run = createRun(1, step("judge", 0));
  await planAndAsk(run, () => DIED);

  // when
  const next = await approveTheRun(run);

  // then
  assert.equal(next.result.done, true);
});

test("should ask the dead calls again after each new plan, also when they died in several rounds", async () => {
  // given
  const run = createRun(1, step("judge", 0));
  await planAndAsk(run, () => DIED);
  await planAndAsk(run, () => DIED);

  // when
  const askedAgain = await planAndAsk(run, () => WORD);

  // then
  assert.deepEqual(askedAgain, ["judge of A1"]);
});

test("should not send a call again in its round when the workflow says that it died, and send it again when the return leaves it out", async () => {
  // given
  const died = createRun(1, step("judge", 0));
  const cut = createRun(1, step("judge", 0));

  // when
  const sentOfTheDied = await planAndAsk(died, () => DIED);
  const sentOfTheCut = await planAndAsk(cut, () => NOT_IN_THE_RETURN);

  // then
  assert.deepEqual([sentOfTheDied.length, sentOfTheCut.length], [1, 2]);
});

test("should ask the dead call of an earlier stage after the open stage, when the plan was made again in between", async () => {
  // given
  const run = createRun(2, step("first", 1) + step("second", 2, `after: ["first"], when: () => true,`));
  await planTheRun(run);
  await returnTheAnswers(run, readSentCalls(await approveTheRun(run)), answersOnly("A1"));

  // when
  const { result } = await planTheRun(run);
  const sent = await askUntilDone(run, await approveTheRun(run), () => WORD);

  // then
  assert.equal(result.approved, true);
  assert.deepEqual(sent, ["second of A1", "first of A2", "second of A2"]);
});

test("should not ask a dead screen again when a judge behind it has its answer, because its answer would make another call of the judge", async () => {
  // given
  const run = createRun(2, step("screen", 1, "isAScreen: true,") + step("judge", 2, `after: ["screen"], asksWithoutAnAnswerBefore: true, when: () => true,`));
  await planAndAsk(run, answersOnly("judge of A1"));

  // when
  const askedAgain = await planAndAsk(run, () => WORD);

  // then
  assert.deepEqual(askedAgain, ["screen of A2", "judge of A2 after w"]);
});

test("should name in the plan only the calls that are left to ask", async () => {
  // given
  const run = createRun(3, step("judge", 0));
  const first = await planTheRun(run);
  await askUntilDone(run, await approveTheRun(run), answersOnly("A1"));

  // when
  const { lines, result } = await planTheRun(run);

  // then
  assert.deepEqual([first.result.calls, result.calls], [3, 2]);
  assert.ok(result.dollars < first.result.dollars);
  assert.ok(lines.includes("plan: 1 call(s) of this run folder have their answer and are not asked again"), lines.join("\n"));
  assert.equal(JSON.parse(fs.readFileSync(path.join(run.runFolder, "plan.json"), "utf8")).stageCosts[0].calls, 3);
});
