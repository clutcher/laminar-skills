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

const writeModelIntoResults = changeTheFixture => {
  const resultsFolder = createTemporaryFolder("design-finish-");
  const given = JSON.parse(fs.readFileSync(FIXTURE, "utf8"));
  changeTheFixture(given);
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(given));
  return { resultsFolder, modelPath };
};

const runFinishModel = ({ resultsFolder, modelPath }) => spawnSync(process.execPath, [FINISH_SCRIPT, "--model", modelPath, "--results", resultsFolder], { encoding: "utf8" });

test("should run the check, the render and the migration when the model has no defect", () => {
  // given
  const given = writeModelIntoResults(() => {});

  // when
  const run = runFinishModel(given);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  const stepNames = run.stdout.split("\n").filter(line => /^\w+\tRESULT /.test(line)).map(line => line.split("\t")[0]);
  assert.deepEqual(stepNames, ["check", "render", "migration"]);
  assert.match(run.stdout.trimEnd().split("\n").at(-2), /^RESULT \{"steps":3,/);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 question ${given.resultsFolder}`);
  assert.ok(fs.existsSync(path.join(given.resultsFolder, "design.md")));
  assert.ok(fs.existsSync(path.join(given.resultsFolder, "migration.md")));
});

test("should stop at the check and write no design.md when the model has a defect", () => {
  // given
  const given = writeModelIntoResults(model => { delete model.decisions.exits[0].failure.handledAt; });

  // when
  const run = runFinishModel(given);

  // then
  assert.notEqual(run.status, 0);
  assert.match(run.stdout, /^defect\t/m);
  assert.match(run.stdout, /^stopped\tcheck\t/m);
  assert.match(run.stdout.trimEnd().split("\n").at(-1), /^RESULT \{"stopped":"check",/);
  assert.equal(fs.existsSync(path.join(given.resultsFolder, "design.md")), false);
  assert.equal(fs.existsSync(path.join(given.resultsFolder, "migration.md")), false);
});

const OPEN_LOOKUP = { run: 3, number: 2, check: "S5", openAfterCeiling: "move the part lookup into PartsCatalogue" };

const CEILING_OF_SHAPE_RUNS = "3";

// The questions of the fixture that stop a plan get an answer, so only the findings decide between ready and question.
const answerEveryQuestion = model => {
  for (const question of model.decisions.questions) question.answer = { option: question.options[0].name, by: "user" };
};

const readOutcome = resultsFolder => JSON.parse(fs.readFileSync(path.join(resultsFolder, "plans/1/outcome.json"), "utf8"));

test("should end the plan ready when the user gave the finding open after the ceiling a reason with says and decidedBy", () => {
  // given
  const given = writeModelIntoResults(model => {
    answerEveryQuestion(model);
    model.decisions.findings = [REPAIR_DESK_CLOSED, { ...OPEN_LOOKUP, reason: "fix apart", says: "the catalogue moves with the stock change", decidedBy: "user" }];
  });

  // when
  const run = runFinishModelAtTheCeiling(given);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.doesNotMatch(run.stdout, /open-after-ceiling/);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 ready ${given.resultsFolder}`);
  assert.deepEqual(readOutcome(given.resultsFolder).openAfterCeiling, []);
});

const SHAPE_REVIEW_TEXT = ["**Run** · shape mode", "## Simplicity", "### Production code", "1. Class `RepairDesk`", "   - Unnamed Part Failure: RepairDesk also counts parts.", "2. Class `PartsCatalogue`", "   - Unnamed Part Failure: PartsCatalogue also looks up the stock.", "## Limits", ""].join("\n");

const createShapeResult = displayName => ({
  ruleId: "S5", level: "warning", message: { text: `S5 on ${displayName}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: `src/main/java/com/example/workshop/${displayName}.java` }, region: { startLine: 3 } } }],
  properties: { abstraction: displayName, scale: "class", check: "S5", test_code: false },
});

// Shape run 3 of the results folder keeps S5 on RepairDesk as item 1 and on PartsCatalogue as item 2, the item OPEN_LOOKUP names.
const writeTheShapeRun = resultsFolder => {
  const runFolder = path.join(resultsFolder, "shape-runs", "3");
  fs.mkdirSync(runFolder, { recursive: true });
  fs.writeFileSync(path.join(runFolder, "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  fs.writeFileSync(path.join(runFolder, "review.md"), SHAPE_REVIEW_TEXT);
  fs.writeFileSync(path.join(runFolder, "review.sarif"), JSON.stringify({ runs: [{ results: [createShapeResult("RepairDesk"), createShapeResult("PartsCatalogue")] }] }));
  return path.join(runFolder, "review.md");
};

const CATALOGUE_DECISION = { displayName: "PartsCatalogue", check: "S5", reason: "question to the author", says: "the plan keeps the stock lookup in the catalogue", decidedBy: "the plan of the task" };

const writeTheDecidedList = (resultsFolder, list) => {
  const decidedPath = path.join(resultsFolder, "decided.json");
  fs.writeFileSync(decidedPath, JSON.stringify(list));
  return decidedPath;
};

const runFinishModelWithTheDecidedList = ({ resultsFolder, modelPath }, list) => {
  const shapeReviewPath = writeTheShapeRun(resultsFolder);
  return spawnSync(process.execPath, [FINISH_SCRIPT, "--model", modelPath, "--results", resultsFolder, "--decided", writeTheDecidedList(resultsFolder, list), "--shape-review", shapeReviewPath, "--ceiling", CEILING_OF_SHAPE_RUNS], { encoding: "utf8" });
};

// Shape run 3 is the last shape run that the ceiling allows.
const runFinishModelAtTheCeiling = ({ resultsFolder, modelPath }, extraArguments = ["--ceiling", CEILING_OF_SHAPE_RUNS]) => {
  const shapeReviewPath = writeTheShapeRun(resultsFolder);
  return spawnSync(process.execPath, [FINISH_SCRIPT, "--model", modelPath, "--results", resultsFolder, "--shape-review", shapeReviewPath, ...extraArguments], { encoding: "utf8" });
};

const REPAIR_DESK_CLOSED = { run: 3, number: 1, closedBy: "RepairDesk names the part count" };

test("should end the plan with the outcome question and list the finding when a shape-run finding is open after the reached ceiling with no decided reason", () => {
  // given
  const given = writeModelIntoResults(model => {
    answerEveryQuestion(model);
    model.decisions.findings = [REPAIR_DESK_CLOSED, OPEN_LOOKUP];
  });

  // when
  const run = runFinishModelAtTheCeiling(given);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /^question\topen-after-ceiling\t/m);
  assert.doesNotMatch(run.stdout, /^defect\t/m);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 question ${given.resultsFolder}`);
  const outcome = readOutcome(given.resultsFolder);
  assert.equal(outcome.outcome, "question");
  assert.deepEqual(outcome.questions, []);
  assert.deepEqual(outcome.openAfterCeiling, [{ ...OPEN_LOOKUP, displayName: "PartsCatalogue" }]);
  assert.deepEqual(outcome.doesNotClose, []);
});

test("should list the display name and the check of the shape run when a finding open after the ceiling names no check", () => {
  // given
  const { check, ...withNoCheck } = OPEN_LOOKUP;
  const given = writeModelIntoResults(model => {
    answerEveryQuestion(model);
    model.decisions.findings = [REPAIR_DESK_CLOSED, withNoCheck];
  });

  // when
  const run = runFinishModelAtTheCeiling(given);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.deepEqual(readOutcome(given.resultsFolder).openAfterCeiling, [{ run: 3, number: 2, displayName: "PartsCatalogue", check: "S5", openAfterCeiling: OPEN_LOOKUP.openAfterCeiling }]);
});

test("should stop at the check with open-without-a-ceiling when a shape-run finding is open after the ceiling and the finish gets no ceiling", () => {
  // given
  const given = writeModelIntoResults(model => {
    answerEveryQuestion(model);
    model.decisions.findings = [REPAIR_DESK_CLOSED, OPEN_LOOKUP];
  });

  // when
  const run = runFinishModelAtTheCeiling(given, []);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(run.stdout, /^defect\topen-without-a-ceiling\tshape run 3 item 2\tthe item 2 \(S5\) of shape run 3 holds openAfterCeiling, and the input states no ceiling of shape runs/m);
  assert.match(run.stdout, /^stopped\tcheck\t/m);
});

test("should end the plan ready when a decided list with no review decides the shape-run item open after the ceiling by its finding key and the model carries the decision", () => {
  // given
  const { displayName, ...decision } = CATALOGUE_DECISION;
  const given = writeModelIntoResults(model => {
    answerEveryQuestion(model);
    model.decisions.findings = [{ run: 3, number: 1, closedBy: "RepairDesk names the part count" }, { ...OPEN_LOOKUP, reason: decision.reason, says: decision.says, decidedBy: decision.decidedBy }];
  });

  // when
  const run = runFinishModelWithTheDecidedList(given, [CATALOGUE_DECISION]);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.doesNotMatch(run.stdout, /^defect\t/m);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 ready ${given.resultsFolder}`);
  assert.deepEqual(readOutcome(given.resultsFolder).openAfterCeiling, []);
  assert.equal(fs.existsSync(path.join(given.resultsFolder, "findings.json")), false);
});

test("should print a decided key not raised and list it in the outcome, and still end the plan ready, when a decided list with no review names a key that no shape run raised", () => {
  // given
  const { displayName, ...decision } = CATALOGUE_DECISION;
  const given = writeModelIntoResults(model => {
    answerEveryQuestion(model);
    model.decisions.findings = [{ run: 3, number: 1, closedBy: "RepairDesk names the part count" }, { ...OPEN_LOOKUP, reason: decision.reason, says: decision.says, decidedBy: decision.decidedBy }];
  });

  // when
  const run = runFinishModelWithTheDecidedList(given, [CATALOGUE_DECISION, { ...CATALOGUE_DECISION, displayName: "StockLedger" }]);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.doesNotMatch(run.stdout, /^defect\t/m);
  assert.match(run.stdout, /^decided key not raised\tStockLedger\tS5\tthe decided list names the finding key StockLedger with the check S5, and no shape run raised it, so it decides nothing in this plan$/m);
  assert.match(run.stdout, /^RESULT \{.*"decidedKeysNotRaised":1,"decidedThroughInterfaceMethod":0\}$/m);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 ready ${given.resultsFolder}`);
  assert.deepEqual(readOutcome(given.resultsFolder).decidedKeysNotRaised, [{ displayName: "StockLedger", check: "S5" }]);
});

test("should write no decidedKeysNotRaised into the outcome when the finish reads no decided list", () => {
  // given
  const given = writeModelIntoResults(answerEveryQuestion);

  // when
  const run = runFinishModel(given);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.equal("decidedKeysNotRaised" in readOutcome(given.resultsFolder), false);
});

test("should stop at the check with decided-not-carried when a decided list with no review decides a shape-run item whose object holds no reason", () => {
  // given
  const given = writeModelIntoResults(model => {
    answerEveryQuestion(model);
    model.decisions.findings = [{ run: 3, number: 1, closedBy: "RepairDesk names the part count" }, OPEN_LOOKUP];
  });

  // when
  const run = runFinishModelWithTheDecidedList(given, [CATALOGUE_DECISION]);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(run.stdout, /^defect\tdecided-not-carried\tPartsCatalogue\tshape run 3, item 2 is decided as question to the author by the plan of the task, and its object of decisions.findings holds reason null/m);
  assert.match(run.stdout, /^stopped\tcheck\t/m);
});

test("should refuse an object by item number in a decided list with no review, because an item number names an item of 1 run only", () => {
  // given
  const given = writeModelIntoResults(model => {
    answerEveryQuestion(model);
    model.decisions.findings = [{ run: 3, number: 1, closedBy: "RepairDesk names the part count" }, OPEN_LOOKUP];
  });
  const { displayName, check, ...byNumber } = CATALOGUE_DECISION;

  // when
  const run = runFinishModelWithTheDecidedList(given, [{ number: 2, ...byNumber }]);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(run.stdout, /^defect\tdecided-key-unknown\t\tthe decided list names item 2, and with no run folder of --review an item number names no item/m);
});
