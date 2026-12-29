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

const createResultsFolderOfAReadyPlan = () => {
  const resultsFolder = createTemporaryFolder("design-finish-shape-run-cut-");
  const given = readJson(FIXTURE);
  for (const question of given.decisions.questions) question.answer = { option: question.options[0].name, by: "user" };
  fs.writeFileSync(path.join(resultsFolder, MODEL_FILE), JSON.stringify(given));
  return resultsFolder;
};

const getShapeRunFolder = (resultsFolder, run) => path.join(resultsFolder, "shape-runs", String(run));

const createResults = notJudged => ({ checkResults: [{ state: "pass" }, ...Array.from({ length: notJudged }, () => ({ state: "not judged" }))] });

const writeJudgedShapeRun = (resultsFolder, run, results) => {
  fs.mkdirSync(getShapeRunFolder(resultsFolder, run), { recursive: true });
  fs.writeFileSync(path.join(getShapeRunFolder(resultsFolder, run), "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  fs.writeFileSync(path.join(getShapeRunFolder(resultsFolder, run), "review.md"), "**Run** · shape mode\n## Limits\n");
  if (results !== undefined) fs.writeFileSync(path.join(getShapeRunFolder(resultsFolder, run), "results.json"), typeof results === "string" ? results : JSON.stringify(results));
};

const runFinishModel = resultsFolder => spawnSync(process.execPath, [FINISH_SCRIPT, "--model", path.join(resultsFolder, MODEL_FILE), "--results", resultsFolder], { encoding: "utf8" });

const getPlanFolder = resultsFolder => path.join(resultsFolder, "plans", "1");

const describeTheCut = (resultsFolder, run, notJudged) => `${path.join(getShapeRunFolder(resultsFolder, run), "results.json")} holds ${notJudged} check(s) not judged, so its review.md is partial; run shape run ${run} again before the plan ends ready`;

test("should refuse ready and name the shape run to run again when its results hold checks that no answer judged", () => {
  // given
  const resultsFolder = createResultsFolderOfAReadyPlan();
  writeJudgedShapeRun(resultsFolder, 1, createResults(0));
  writeJudgedShapeRun(resultsFolder, 2, createResults(3));
  const cutLine = `defect\tshape-run-cut\tshape run 2\t${describeTheCut(resultsFolder, 2, 3)}`;

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.deepEqual(run.stdout.trimEnd().split("\n").slice(-3), [cutLine, "stopped\tshape runs\t1 shape run(s) cut", 'RESULT {"stopped":"shape runs","exit":1}']);
  assert.deepEqual(readJson(path.join(getPlanFolder(resultsFolder), "finish-stop.json")), { plan: 1, at: "shape runs", says: "1 shape run(s) cut", exit: 1, lines: [cutLine] });
  assert.equal(fs.existsSync(path.join(getPlanFolder(resultsFolder), "outcome.json")), false);
});

test("should refuse ready when an earlier version cut the shape run, and end ready once the run is judged again in its folder", () => {
  // given
  const resultsFolder = createResultsFolderOfAReadyPlan();
  writeJudgedShapeRun(resultsFolder, 1);
  const earlierResults = path.join(getShapeRunFolder(resultsFolder, 1), "merge-return.json");
  fs.writeFileSync(earlierResults, JSON.stringify({ counts: { failed: 56 } }));

  // when
  const cut = runFinishModel(resultsFolder);
  writeJudgedShapeRun(resultsFolder, 1, createResults(0));
  const judgedAgain = runFinishModel(resultsFolder);

  // then
  assert.equal(cut.status, 1, cut.stdout + cut.stderr);
  assert.ok(cut.stdout.includes(`${earlierResults} holds 56 check(s) not judged, so its review.md is partial; run shape run 1 again before the plan ends ready`), cut.stdout);
  assert.equal(judgedAgain.status, 0, judgedAgain.stdout + judgedAgain.stderr);
});

test("should name a shape run not judged and a cut shape run together", () => {
  // given
  const resultsFolder = createResultsFolderOfAReadyPlan();
  writeJudgedShapeRun(resultsFolder, 1, createResults(1));
  fs.mkdirSync(getShapeRunFolder(resultsFolder, 2), { recursive: true });
  fs.writeFileSync(path.join(getShapeRunFolder(resultsFolder, 2), "prepare.json"), "{}");

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.equal(readJson(path.join(getPlanFolder(resultsFolder), "finish-stop.json")).says, "1 shape run(s) not judged, 1 shape run(s) cut");
});

test("should end the plan ready when no results hold a check that no answer judged", () => {
  // given
  const resultsFolder = createResultsFolderOfAReadyPlan();
  writeJudgedShapeRun(resultsFolder, 1, createResults(0));
  writeJudgedShapeRun(resultsFolder, 2);
  writeJudgedShapeRun(resultsFolder, 3, "{ not json");
  writeJudgedShapeRun(resultsFolder, 4, {});

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 ready ${resultsFolder}`);
});

test("should leave the outcome to the question when a question stops the plan and a shape run is cut", () => {
  // given
  const resultsFolder = createTemporaryFolder("design-finish-shape-run-cut-question-");
  fs.writeFileSync(path.join(resultsFolder, MODEL_FILE), JSON.stringify(readJson(FIXTURE)));
  writeJudgedShapeRun(resultsFolder, 1, createResults(2));

  // when
  const run = runFinishModel(resultsFolder);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 question ${resultsFolder}`);
});
