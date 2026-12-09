import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const featureFolder = path.join(here, "fixtures/design/fix-path-f");
const featureModelPath = path.join(featureFolder, "results/design-model.json");

const { readDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { listMigrationSteps } = await import(path.join(scripts, "migration/MigrationSteps.mjs"));
const { SELF_CHECK_JUDGES, estimateSelfCheckCost, formatSelfCheckCostLine } = await import(path.join(scripts, "migration/SelfCheckCost.mjs"));
const { readRunFolder } = await import(path.join(scripts, "round/RunFolder.mjs"));
const { listSelfCheckItems } = await import(path.join(scripts, "round/SelfCheckItems.mjs"));
const { writeDesignText } = await import(path.join(scripts, "render/DesignText.mjs"));
const { readSelfChecksOfThePlans, SELF_CHECK_FILE } = await import(path.join(scripts, "plan/PlanFolder.mjs"));

const RETURN_PATTERN = /^return (.*)$/m;

const readMigrationReturn = workflowFilePath => JSON.parse(RETURN_PATTERN.exec(fs.readFileSync(workflowFilePath, "utf8"))[1]);

test("should estimate the self-check of each feature F group near the calls a prepare of its written files planned", () => {
  // given
  const model = readDesignModel(featureModelPath);
  const steps = listMigrationSteps(model);

  // when
  const judgeCallsOfTheGroups = [1, 2, 3].map(group => estimateSelfCheckCost(model, steps, group).judgeCalls);

  // then
  assert.deepEqual(judgeCallsOfTheGroups, [18, 10, 51]);
});

test("should price each feature F group by the measured dollars per planned judge call with the helper calls and the answer round", () => {
  // given
  const model = readDesignModel(featureModelPath);
  const steps = listMigrationSteps(model);

  // when
  const dollarsOfTheGroups = [1, 2, 3].map(group => estimateSelfCheckCost(model, steps, group).dollars);

  // then
  assert.deepEqual(dollarsOfTheGroups, [0.57, 0.47, 1.02]);
});

test("should write the self-check line of each group under its heading and the self-check fields into migration.workflow.js", () => {
  // given
  const folder = createTemporaryFolder("design-self-check-migration-");
  const outPath = path.join(folder, "migration.md");

  // when
  const run = spawnSync(process.execPath, [path.join(scripts, "planMigration.mjs"), "--model", featureModelPath, "--out", outPath, "--plan", "2"], { encoding: "utf8" });

  // then
  assert.equal(run.status, 0, run.stderr);
  assert.match(fs.readFileSync(outPath, "utf8"), /^## Migration group 3\n\nSelf-check: judge calls about 51 · dollars about \$\d+\.\d\d\n\n/m);
  const migrationReturn = readMigrationReturn(path.join(folder, "migration.workflow.js"));
  assert.equal(migrationReturn.plan, 2);
  assert.deepEqual(migrationReturn.selfCheckJudges, [...SELF_CHECK_JUDGES]);
  assert.equal(migrationReturn.reviewScripts, path.resolve(scripts, "../../review/scripts"));
  assert.equal(migrationReturn.designScripts, scripts);
  assert.deepEqual(migrationReturn.groups.map(group => group.selfCheckCost.judgeCalls), [18, 10, 51]);
});

test("should list the kept findings of a self-check run folder with their item numbers and no item to consider", () => {
  // given
  const run = readRunFolder(path.join(featureFolder, "run"), false);

  // when
  const items = listSelfCheckItems(run);

  // then
  assert.deepEqual(items.kept.map(item => `${item.number} ${item.check}`), ["1 S2", "2 S2", "3 S2", "4 S5", "5 S5"]);
  assert.equal(items.kept[0].displayName, "amount in GiftCardService#charge");
  assert.deepEqual(items.toConsider, []);
});

test("should print the selfCheckItems RESULT line that the helper returns to the writer workflow", () => {
  // when
  const run = spawnSync(process.execPath, [path.join(scripts, "selfCheckItems.mjs"), "--run", path.join(featureFolder, "run")], { encoding: "utf8" });

  // then
  assert.equal(run.status, 0, run.stderr);
  const resultLine = run.stdout.split("\n").find(line => line.startsWith("RESULT "));
  assert.equal(JSON.parse(resultLine.slice("RESULT ".length)).kept.length, 5);
});

test("should print 1 self-check line per group of each plan under the rows of the rounds", () => {
  // given
  const resultsFolder = createTemporaryFolder("design-self-check-results-");
  fs.mkdirSync(path.join(resultsFolder, "plans/1"), { recursive: true });
  const answered = { group: 1, judgeCalls: 14, kept: [{ number: 1 }, { number: 2 }], toConsider: [{ number: 3 }], fixed: 1, recorded: { "changes-the-model": 1 }, unanswered: [] };
  const notRun = { group: 2, notRun: "the cost line is above the threshold of the cost check" };
  fs.writeFileSync(path.join(resultsFolder, "plans/1", SELF_CHECK_FILE), JSON.stringify([answered, notRun]));
  const model = readDesignModel(featureModelPath);

  // when
  const designText = writeDesignText(model, [], new Set(), readSelfChecksOfThePlans(resultsFolder));

  // then
  assert.match(designText, /^- Plan 1, group 1: judge calls 14 · kept 2 · fixed 1 · recorded changes-the-model 1 · to consider 1$/m);
  assert.match(designText, /^- Plan 1, group 2: not run, the cost line is above the threshold of the cost check$/m);
});

test("should format the self-check cost line with 2 decimals of dollars", () => {
  // when
  const line = formatSelfCheckCostLine({ judgeCalls: 18, dollars: 0.4 });

  // then
  assert.equal(line, "Self-check: judge calls about 18 · dollars about $0.40");
});

test("should print the decided and the decided but changed since counts on the self-check line of a group that holds them", () => {
  // given
  const resultsFolder = createTemporaryFolder("design-self-check-changed-since-");
  fs.mkdirSync(path.join(resultsFolder, "plans/1"), { recursive: true });
  const decidedResult = { check: "S2", displayName: "FerryBooking#cancel", reason: "question to the author" };
  const changedSinceResult = { check: "S5", displayName: "BerthPlan", reason: "fix apart" };
  const group = { group: 1, judgeCalls: 6, kept: [], toConsider: [], decided: [decidedResult], changedSince: [changedSinceResult, { ...changedSinceResult, check: "S1" }], fixed: 0, recorded: {}, unanswered: [] };
  fs.writeFileSync(path.join(resultsFolder, "plans/1", SELF_CHECK_FILE), JSON.stringify([group]));

  // when
  const designText = writeDesignText(readDesignModel(featureModelPath), [], new Set(), readSelfChecksOfThePlans(resultsFolder));

  // then
  assert.match(designText, /^- Plan 1, group 1: judge calls 6 · kept 0 · fixed 0 · to consider 0 · 1 decided · 2 decided but changed since$/m);
});
