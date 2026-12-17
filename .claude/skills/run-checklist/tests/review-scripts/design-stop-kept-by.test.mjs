import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { acceptEveryItemOfTheAnswerCheck } from "./answer-check-returns.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const SCRIPTS = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const STOP_SAYS = "rename the local isJobOpenOrReopened to shouldNotifyCustomer, the name of the parameter it is passed as";

const KEPT_BY = "references/naming.md, section 10: a boolean named for what its condition looks for";

const createAnswerOfACommittedGroup = keptBy => ({ reason: "fix-changes-the-model", at: "RepairDesk#finishJob", says: STOP_SAYS, plan: 1, group: 2, committed: true, ...(keptBy === undefined ? {} : { keptBy }) });

// 1 results folder whose model holds 1 answer of a committed group, with every question answered.
const writeTheResults = stop => {
  const resultsFolder = createTemporaryFolder("design-stop-kept-by-");
  const model = JSON.parse(fs.readFileSync(FIXTURE, "utf8"));
  for (const question of model.decisions.questions) question.answer = { option: question.options[0].name, by: "user" };
  model.decisions.stops = [stop];
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(model));
  return { resultsFolder, modelPath };
};

const runTheFinish = given => spawnSync(process.execPath, [path.join(SCRIPTS, "finishModel.mjs"), "--model", given.modelPath, "--results", given.resultsFolder], { encoding: "utf8" });

const readTheStopRow = resultsFolder => fs.readFileSync(path.join(resultsFolder, "design.md"), "utf8").split("\n").find(line => line.includes(STOP_SAYS));

test("should print the rule that keeps the model after what an answer of a committed group says", () => {
  // given
  const given = writeTheResults(createAnswerOfACommittedGroup(KEPT_BY));
  acceptEveryItemOfTheAnswerCheck(given.resultsFolder, createTemporaryFolder("design-stop-kept-by-repository-"));

  // when
  const finish = runTheFinish(given);

  // then
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  assert.ok(readTheStopRow(given.resultsFolder).endsWith(`| ${STOP_SAYS}; kept by ${KEPT_BY} |`));
});

test("should print only what a stop says when the designer keeps no rule", () => {
  // given
  const given = writeTheResults(createAnswerOfACommittedGroup(undefined));

  // when
  const finish = runTheFinish(given);

  // then
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  assert.ok(readTheStopRow(given.resultsFolder).endsWith(`| ${STOP_SAYS} |`));
});
