import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const FINISH_SCRIPT = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts/finishModel.mjs");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");
const MODEL_FILE = "design-model.json";

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

// The questions of the fixture that stop a plan get an answer, so the plan of the fixture is ready.
const answerEveryQuestion = model => {
  for (const question of model.decisions.questions) question.answer = { option: question.options[0].name, by: "user" };
};

const writeModelIntoResults = changeTheFixture => {
  const resultsFolder = createTemporaryFolder("design-finish-shape-runs-");
  const given = readJson(FIXTURE);
  changeTheFixture(given);
  fs.writeFileSync(path.join(resultsFolder, MODEL_FILE), JSON.stringify(given));
  return resultsFolder;
};

const getShapeRunFolder = (resultsFolder, run) => path.join(resultsFolder, "shape-runs", String(run));

// The prepare command writes prepare.json into the run folder of a shape run, and the render writes review.md there once the run is judged.
const writePreparedShapeRun = (resultsFolder, run) => {
  fs.mkdirSync(getShapeRunFolder(resultsFolder, run), { recursive: true });
  fs.writeFileSync(path.join(getShapeRunFolder(resultsFolder, run), "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
};

const writeJudgedShapeRun = (resultsFolder, run) => {
  writePreparedShapeRun(resultsFolder, run);
  fs.writeFileSync(path.join(getShapeRunFolder(resultsFolder, run), "review.md"), "**Run** · shape mode\n## Limits\n");
};

const runFinishModel = resultsFolder => spawnSync(process.execPath, [FINISH_SCRIPT, "--model", path.join(resultsFolder, MODEL_FILE), "--results", resultsFolder], { encoding: "utf8" });

const getPlanFolder = resultsFolder => path.join(resultsFolder, "plans", "1");

const NOT_JUDGED_SAYS = "holds a plan and no review.md, so its judges were not asked or its results command did not run, and a plan whose tree no shape judge read is not ready";

test("should refuse ready and write the finish stop when a shape run holds prepare.json and no review.md", () => {
  // given
  const resultsFolder = writeModelIntoResults(answerEveryQuestion);
  writeJudgedShapeRun(resultsFolder, 1);
  writePreparedShapeRun(resultsFolder, 2);
  const notJudgedLine = `defect\tshape-run-not-judged\tshape run 2\t${getShapeRunFolder(resultsFolder, 2)} ${NOT_JUDGED_SAYS}`;

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.deepEqual(run.stdout.trimEnd().split("\n").slice(-3), [notJudgedLine, "stopped\tshape runs\t1 shape run(s) not judged", 'RESULT {"stopped":"shape runs","exit":1}']);
  assert.deepEqual(readJson(path.join(getPlanFolder(resultsFolder), "finish-stop.json")), { plan: 1, at: "shape runs", says: "1 shape run(s) not judged", exit: 1, lines: [notJudgedLine] });
  assert.equal(fs.existsSync(path.join(getPlanFolder(resultsFolder), "outcome.json")), false);
});

test("should leave only the outcome when the finish passes after the shape run that stopped it was judged", () => {
  // given
  const resultsFolder = writeModelIntoResults(answerEveryQuestion);
  writePreparedShapeRun(resultsFolder, 1);
  const stoppedRun = runFinishModel(resultsFolder);
  writeJudgedShapeRun(resultsFolder, 1);

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(stoppedRun.status, 1, stoppedRun.stdout + stoppedRun.stderr);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.deepEqual(fs.readdirSync(getPlanFolder(resultsFolder)).filter(name => name.endsWith(".json") && name !== MODEL_FILE && name !== "decided-review.json"), ["outcome.json"]);
});

test("should end the plan ready when every shape run holds review.md", () => {
  // given
  const resultsFolder = writeModelIntoResults(answerEveryQuestion);
  writeJudgedShapeRun(resultsFolder, 1);
  writeJudgedShapeRun(resultsFolder, 2);

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 ready ${resultsFolder}`);
});

// A host where the shape check cannot run and no calling session runs it for you prepares no shape run, so its results folder holds no shape-runs folder.
test("should end the plan ready when the results folder holds no shape run", () => {
  // given
  const resultsFolder = writeModelIntoResults(answerEveryQuestion);

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 ready ${resultsFolder}`);
});

test("should end the plan ready when a folder of shape-runs holds no prepare.json", () => {
  // given
  const resultsFolder = writeModelIntoResults(answerEveryQuestion);
  fs.mkdirSync(getShapeRunFolder(resultsFolder, 1), { recursive: true });

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 ready ${resultsFolder}`);
});

// A plan that ends with a question goes to no writer, so a shape run not judged does not stop it.
test("should end the plan with the outcome question when a question stops it and a shape run holds no review.md", () => {
  // given
  const resultsFolder = writeModelIntoResults(() => {});
  writePreparedShapeRun(resultsFolder, 1);

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 question ${resultsFolder}`);
  assert.equal(fs.existsSync(path.join(getPlanFolder(resultsFolder), "finish-stop.json")), false);
});
