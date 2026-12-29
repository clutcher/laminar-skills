import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";
import { AGENT_OF_THE_PLUGIN, approveTheRun, createClassRecords, createTargetsRun, planTheRun, readResults, readSentCalls, returnTheAnswers, WORD_SCHEMA, writeCheck, writeCheckScript } from "./targetsRunFixture.mjs";

const { runNextCommand, runResultsCommand } = await import(pathToFileURL(path.join(ASK_SCRIPTS_FOLDER, "../cli/LaterCommands.mjs")).href);

// What a helper of a check reads stands in a file, so a test can change what the helper gives.
const HELPERS = `
import fs from "node:fs";
const say = name => fs.readFileSync(new URL("./" + name, import.meta.url), "utf8");
`;

const NUMBER_BY_STEP_NAME_MAP = Object.freeze({ judge: 0, first: 1, second: 2 });

const step = (name, extra, writeMessage) => `${name}: { ask: "PF9${NUMBER_BY_STEP_NAME_MAP[name]}-${name}", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, ${extra} writeMessage: ${writeMessage} },`;

const createRun = steps => createTargetsRun({
  abstractions: createClassRecords(1),
  scripts: { "PF.mjs": writeCheckScript({ checks: writeCheck("judge", { targets: `() => [{ ids: ["A1"] }]`, steps }), helpers: HELPERS }), "first.txt": "old first", "second.txt": "old second" },
});

const createRunOfTwoStages = () => createRun(step("first", "", `() => say("first.txt")`) + step("second", `after: ["first"], when: () => true,`, `() => say("second.txt")`));

const changeTheText = (run, name) => fs.writeFileSync(path.join(run.checksFolder, name), `new ${name}`);

const readMessages = calls => calls.map(({ message }) => message);

const nextWithNoReturn = run => runNextCommand(run.runFolder, {}, run.workingFolder);

test("should stop and ask for a new plan when a helper of a first stage call changed", async () => {
  // given
  const run = createRunOfTwoStages();
  await planTheRun(run);
  const sent = readSentCalls(await approveTheRun(run));

  // when
  changeTheText(run, "first.txt");

  // then
  await assert.rejects(returnTheAnswers(run, sent, () => ({ word: "w" })), /changed after the plan/);
  const planned = await planTheRun(run);
  assert.equal(planned.result.approved, false);
  assert.deepEqual(readMessages(readSentCalls(await approveTheRun(run))), ["new first.txt"]);
});

for (const [command, run_] of [
  ["next with no return", run => nextWithNoReturn(run)],
  ["next with a return", (run, sent) => returnTheAnswers(run, sent, () => ({ word: "w" }))],
  ["results", run => runResultsCommand(run.runFolder, {}, run.workingFolder)],
]) {
  test(`should stop ${command} when an open call is no longer among the calls of its stage`, async () => {
    // given
    const run = createRunOfTwoStages();
    await planTheRun(run);
    const second = readSentCalls(await returnTheAnswers(run, readSentCalls(await approveTheRun(run)), () => ({ word: "w" })));

    // when
    changeTheText(run, "second.txt");

    // then
    await assert.rejects(run_(run, second), /stage 2 no longer .*PF92 A1.*run plan again/s);
  });
}

test("should drop the open stage and keep the valid answers when plan runs after a later call changed", async () => {
  // given
  const run = createRunOfTwoStages();
  await planTheRun(run);
  await returnTheAnswers(run, readSentCalls(await approveTheRun(run)), () => ({ word: "w" }));
  changeTheText(run, "second.txt");

  // when
  const { result } = await planTheRun(run);
  const sent = readSentCalls(await approveTheRun(run));

  // then
  assert.equal(result.approved, false);
  assert.deepEqual(readMessages(sent), ["new second.txt"]);
});

const createRunWithAFile = () => createRun(step("judge", `writeFile: () => "the text",`, `(fields, answers, given) => given.filePath`));

test("should stop when the run folder moved while a stage with a given file is open", async () => {
  // given
  const run = createRunWithAFile();
  await planTheRun(run);
  await approveTheRun(run);
  const moved = { ...run, runFolder: path.join(run.workingFolder, "moved") };

  // when
  fs.renameSync(run.runFolder, moved.runFolder);

  // then
  await assert.rejects(nextWithNoReturn(moved), /changed after the plan/);
});

test("should write a given file again when it is gone before next hands out its call", async () => {
  // given
  const run = createRunWithAFile();
  await planTheRun(run);
  await approveTheRun(run);
  fs.rmSync(path.join(run.runFolder, "given-files"), { recursive: true });

  // when
  const [call] = readSentCalls(await nextWithNoReturn(run));

  // then
  assert.equal(fs.readFileSync(call.message, "utf8"), "the text");
});

test("should give the results when the open stage still holds its calls", async () => {
  // given
  const run = createRunOfTwoStages();
  await planTheRun(run);
  await approveTheRun(run);

  // when
  const results = await readResults(run);

  // then
  assert.equal(results.checkResults[0].state, "not judged");
});
