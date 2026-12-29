import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ASK_SCRIPTS_FOLDER } from "./askFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { createWorkflowCall, readWorkflowReturn, writeStageFile } = await import(path.join(ASK_SCRIPTS_FOLDER, "StageFiles.mjs"));
const { AskStop } = await import(path.join(ASK_SCRIPTS_FOLDER, "AskStop.mjs"));

const HOSTILE_MESSAGE = 'Name: "); process.exit(1); ("\u2028\u2029`${1}`\n';

const createCallOfTheStage = ({ schema, ...call }) => ({ ...call, createSchema: () => schema });

const loadCalls = stageFile => new Function(fs.readFileSync(stageFile, "utf8").replace("export const meta", "const meta"))();

const writeReturnFile = value => {
  const returnFile = path.join(createTemporaryFolder("return-"), "task.output");
  fs.writeFileSync(returnFile, typeof value === "string" ? value : JSON.stringify(value));
  return returnFile;
};

test("should keep each message as text when a message holds code and line separators", () => {
  // given
  const runFolder = createTemporaryFolder("stage-run-");
  const call = { callHash: "a1", label: "PF1", agentType: "laminar:abstraction-review-pf1-what-the-name-predicts", model: "haiku", effort: "low", message: HOSTILE_MESSAGE, schema: { type: "object" } };

  // when
  const { args } = writeStageFile(runFolder, 1, [createCallOfTheStage(call)]);

  // then
  const [stageFile] = args.stageFiles;
  assert.doesNotMatch(fs.readFileSync(stageFile, "utf8"), /[\u2028\u2029]/);
  assert.deepEqual(loadCalls(stageFile), [call]);
});

const LIMIT_OF_A_SCRIPT_IN_BYTES = 524288;

const createCallOfSize = (callHash, characters) => ({ callHash, label: `PF/misleadingName/step ${callHash}`, agentType: "laminar:a", model: "haiku", effort: "low", message: "ü".repeat(characters), schema: { type: "object" } });

const createCallsOverTheLimit = () => Array.from({ length: 12 }, (_, index) => createCallOfSize(`a${index}`, 50_000));

test("should write several files under the limit with every call in its order when the calls of a stage are over the limit", () => {
  // given
  const runFolder = createTemporaryFolder("stage-run-");
  const calls = createCallsOverTheLimit();

  // when
  const { files, args } = writeStageFile(runFolder, 1, calls.map(createCallOfTheStage));

  // then
  assert.ok(files.length > 1);
  assert.ok(args.stageFiles.every(stageFile => fs.statSync(stageFile).size < LIMIT_OF_A_SCRIPT_IN_BYTES));
  assert.deepEqual(args.stageFiles.flatMap(loadCalls), calls);
});

test("should leave no file of the time before when a stage is written again with fewer calls", () => {
  // given
  const runFolder = createTemporaryFolder("stage-run-");
  writeStageFile(runFolder, 1, createCallsOverTheLimit().map(createCallOfTheStage));

  // when
  writeStageFile(runFolder, 1, [createCallOfTheStage(createCallOfSize("b1", 10))]);

  // then
  assert.deepEqual(createWorkflowCall(runFolder, 1).files, ["stages/1.1.workflow.js"]);
  assert.deepEqual(fs.readdirSync(path.join(runFolder, "stages")), ["1.1.workflow.js"]);
});

test("should stop and write no file when 1 call alone is over the limit", () => {
  // given
  const runFolder = createTemporaryFolder("stage-run-");

  // when
  const write = () => writeStageFile(runFolder, 1, [createCallOfTheStage(createCallOfSize("big", 300_000))]);

  // then
  assert.throws(write, AskStop);
  assert.throws(write, /PF\/misleadingName\/step big needs a stage file of \d+ bytes/);
  assert.equal(fs.existsSync(path.join(runFolder, "stages")), false);
});

test("should read the answers when the file is a task output with the return under result", () => {
  // given
  const returnFile = writeReturnFile({ summary: "done", result: { answers: [{ callHash: "a1", answer: {} }] } });

  // when
  const workflowReturn = readWorkflowReturn(returnFile);

  // then
  assert.deepEqual(workflowReturn.answers, [{ callHash: "a1", answer: {} }]);
});

test("should read the answers when the file holds only the bare return", () => {
  // given
  const returnFile = writeReturnFile({ answers: [] });

  // when
  const workflowReturn = readWorkflowReturn(returnFile);

  // then
  assert.deepEqual(workflowReturn.answers, []);
});

test("should stop when the workflow did not run", () => {
  // given
  const returnFile = writeReturnFile({ result: { stopped: "no stage file" } });

  // when
  const read = () => readWorkflowReturn(returnFile);

  // then
  assert.throws(read, AskStop);
  assert.throws(read, /no stage file/);
});

test("should stop when the file is not JSON", () => {
  // given
  const returnFile = writeReturnFile("not json");

  // when
  const read = () => readWorkflowReturn(returnFile);

  // then
  assert.throws(read, /is not JSON/);
});
