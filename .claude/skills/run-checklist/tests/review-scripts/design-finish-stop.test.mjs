import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");
// The start command reads only the head of a repository where the results folder holds no model, so the repository of these tests serves.
const REPOSITORY_ROOT = path.resolve(here, "../../../../..");
const MODEL_FILE = "design-model.json";
const OUTCOME_FILE = "outcome.json";
const FINISH_STOP_FILE = "finish-stop.json";

const runScript = (script, words) => spawnSync(process.execPath, [path.join(scripts, script), ...words], { encoding: "utf8" });

const runFinishModel = (resultsFolder, words = []) => runScript("finishModel.mjs", ["--model", path.join(resultsFolder, MODEL_FILE), "--results", resultsFolder, ...words]);

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

const writeModelIntoResults = changeTheFixture => {
  const resultsFolder = createTemporaryFolder("design-finish-stop-");
  const given = readJson(FIXTURE);
  changeTheFixture(given);
  fs.writeFileSync(path.join(resultsFolder, MODEL_FILE), JSON.stringify(given));
  return resultsFolder;
};

const removeTheHandlerOfTheFirstExit = model => { delete model.decisions.exits[0].failure.handledAt; };

const getPlanFolder = (resultsFolder, plan) => path.join(resultsFolder, "plans", String(plan));

const listPlanFiles = (resultsFolder, plan) => fs.readdirSync(getPlanFolder(resultsFolder, plan)).filter(name => name === OUTCOME_FILE || name === FINISH_STOP_FILE);

const READY_OUTCOME = { plan: 1, outcome: "ready", questions: [], considerations: [], stop: null };

test("should write the finish stop with the defect lines of the check when the check stops", () => {
  // given
  const resultsFolder = writeModelIntoResults(removeTheHandlerOfTheFirstExit);

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  const defectLines = run.stdout.split("\n").filter(line => line.startsWith("defect\t"));
  assert.ok(defectLines.length > 0);
  assert.deepEqual(readJson(path.join(getPlanFolder(resultsFolder, 1), FINISH_STOP_FILE)), { plan: 1, at: "check", says: "checkDesign.mjs exited 1", exit: 1, lines: defectLines });
  assert.equal(run.stdout.trimEnd().split("\n").at(-2), "stopped\tcheck\tcheckDesign.mjs exited 1");
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), 'RESULT {"stopped":"check","exit":1}');
  assert.deepEqual(listPlanFiles(resultsFolder, 1), [FINISH_STOP_FILE]);
});

test("should write the finish stop with the stop message of the render when the render stops", () => {
  // given
  const resultsFolder = writeModelIntoResults(() => {});
  const roundsFolder = path.join(resultsFolder, "rounds");
  fs.mkdirSync(path.join(roundsFolder, "1"), { recursive: true });
  fs.writeFileSync(path.join(roundsFolder, "1", "counts.json"), "{not json");

  // when
  const run = runFinishModel(resultsFolder, ["--rounds", roundsFolder]);

  // then
  assert.equal(run.status, 2, run.stdout + run.stderr);
  const finishStop = readJson(path.join(getPlanFolder(resultsFolder, 1), FINISH_STOP_FILE));
  assert.deepEqual({ ...finishStop, lines: finishStop.lines.length }, { plan: 1, at: "render", says: "renderDesign.mjs exited 2", exit: 2, lines: 1 });
  assert.match(finishStop.lines[0], /^rounds: cannot read .*counts\.json/);
  assert.match(run.stdout, /^stopped\trender\trenderDesign\.mjs exited 2$/m);
});

test("should write the finish stop with the defect lines of the migration when the migration stops", () => {
  // given
  const resultsFolder = writeModelIntoResults(() => {});
  for (const plan of [1, 2]) fs.mkdirSync(getPlanFolder(resultsFolder, plan), { recursive: true });
  fs.writeFileSync(path.join(getPlanFolder(resultsFolder, 1), OUTCOME_FILE), JSON.stringify(READY_OUTCOME));
  fs.copyFileSync(path.join(resultsFolder, MODEL_FILE), path.join(getPlanFolder(resultsFolder, 1), MODEL_FILE));

  // when
  const run = runFinishModel(resultsFolder, ["--classes", "UnknownClass"]);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.deepEqual(readJson(path.join(getPlanFolder(resultsFolder, 2), FINISH_STOP_FILE)), {
    plan: 2,
    at: "migration",
    says: "planMigration.mjs exited 1",
    exit: 1,
    lines: ["defect\tchanged-class-not-in-model\t--classes names UnknownClass, and the model holds no such class"],
  });
});

test("should leave only the outcome when a finish of the same plan passes after a stop", () => {
  // given
  const resultsFolder = writeModelIntoResults(removeTheHandlerOfTheFirstExit);
  const stoppedRun = runFinishModel(resultsFolder);
  const fixedModel = readJson(FIXTURE);
  fs.writeFileSync(path.join(resultsFolder, MODEL_FILE), JSON.stringify(fixedModel));

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(stoppedRun.status, 1);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.deepEqual(listPlanFiles(resultsFolder, 1), [OUTCOME_FILE]);
});

test("should write no finish stop when the finish passes with no earlier stop", () => {
  // given
  const resultsFolder = writeModelIntoResults(() => {});

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.deepEqual(listPlanFiles(resultsFolder, 1), [OUTCOME_FILE]);
});

test("should keep the plan number when the last plan folder holds only a finish stop", () => {
  // given
  const resultsFolder = createTemporaryFolder("design-finish-stop-start-");
  fs.mkdirSync(getPlanFolder(resultsFolder, 1), { recursive: true });
  fs.writeFileSync(path.join(getPlanFolder(resultsFolder, 1), FINISH_STOP_FILE), JSON.stringify({ plan: 1, at: "check", says: "checkDesign.mjs exited 1", exit: 1, lines: [] }));

  // when
  const run = runScript("startPlan.mjs", ["--results", resultsFolder, "--repo", REPOSITORY_ROOT]);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /^plan: 1$/m);
  assert.equal(fs.existsSync(getPlanFolder(resultsFolder, 2)), false);
});
