import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const SCRIPTS = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const LOOKUP_KEY = "PartsCatalogue";

const WHAT_WAS_TRIED = "a rename of the stock lookup and a move into StockLedger were tried, and the supplier feed fixes the name of the lookup, so no change of the tree and no other reason class fits";

const QUESTION_TO_THE_AUTHOR = "question to the author";

const readTheFixture = () => JSON.parse(fs.readFileSync(FIXTURE, "utf8"));

// The questions of the fixture that stop a plan get an answer, so only the findings decide the outcome.
const answerEveryQuestion = model => {
  for (const question of model.decisions.questions) question.answer = { option: question.options[0].name, by: "user" };
};

const createShapeResult = check => ({
  ruleId: check, level: "warning", message: { text: `${check} on ${LOOKUP_KEY}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: `src/main/java/com/example/workshop/${LOOKUP_KEY}.java` }, region: { startLine: 3 } } }],
  properties: { abstraction: LOOKUP_KEY, scale: "class", check, test_code: false },
});

const SECTION_OF_THE_KEPT_ITEM = "## Simplicity";

const SECTION_OF_AN_ITEM_TO_CONSIDER = "## To consider";

const writeTheReviewText = section => ["**Run** · shape mode", section, "### Production code", `1. Class \`${LOOKUP_KEY}\``, `   - Unnamed Part Failure: ${LOOKUP_KEY} also looks up the stock.`, "## Limits", ""].join("\n");

// 1 results folder with 1 shape run that keeps 1 item on PartsCatalogue in the given section, and a model whose only object of decisions.findings leaves that item as a question to the author.
const writeTheResults = section => {
  const resultsFolder = createTemporaryFolder("design-shape-question-");
  const runFolder = path.join(resultsFolder, "shape-runs", "1");
  fs.mkdirSync(runFolder, { recursive: true });
  fs.writeFileSync(path.join(runFolder, "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  fs.writeFileSync(path.join(runFolder, "review.md"), writeTheReviewText(section));
  fs.writeFileSync(path.join(runFolder, "review.sarif"), JSON.stringify({ runs: [{ results: [createShapeResult("S5")] }] }));
  fs.writeFileSync(path.join(runFolder, "shape-model.json"), JSON.stringify(readTheFixture()));
  const model = readTheFixture();
  answerEveryQuestion(model);
  model.decisions.findings = [{ run: 1, number: 1, reason: QUESTION_TO_THE_AUTHOR, says: WHAT_WAS_TRIED }];
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(model));
  return { resultsFolder, modelPath, shapeReviewArguments: ["--shape-review", path.join(runFolder, "review.md")] };
};

const runTheCheck = (given, extraArguments = []) => spawnSync(process.execPath, [path.join(SCRIPTS, "checkDesign.mjs"), "--model", given.modelPath, ...given.shapeReviewArguments, ...extraArguments], { encoding: "utf8" });

const runTheFinish = (given, extraArguments = []) => spawnSync(process.execPath, [path.join(SCRIPTS, "finishModel.mjs"), "--model", given.modelPath, "--results", given.resultsFolder, ...given.shapeReviewArguments, ...extraArguments], { encoding: "utf8" });

const readOutcome = resultsFolder => JSON.parse(fs.readFileSync(path.join(resultsFolder, "plans/1/outcome.json"), "utf8"));

const readThePlanLine = run => run.stdout.trimEnd().split("\n").at(-1);

const THE_SHAPE_QUESTION = Object.freeze({ run: 1, number: 1, displayName: LOOKUP_KEY, check: "S5", says: WHAT_WAS_TRIED });

test("should take a question to the author on a kept item of a shape run in autonomous mode and end the plan with the outcome question and the item under questions", () => {
  // given
  const given = writeTheResults(SECTION_OF_THE_KEPT_ITEM);

  // when
  const check = runTheCheck(given, ["--autonomous"]);
  const finish = runTheFinish(given, ["--autonomous"]);

  // then
  assert.doesNotMatch(check.stdout, /reason-not-autonomous/);
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  assert.equal(readThePlanLine(finish), `plan 1 question ${given.resultsFolder}`);
  const outcome = readOutcome(given.resultsFolder);
  assert.deepEqual(outcome.questions, [THE_SHAPE_QUESTION]);
  assert.deepEqual(outcome.considerations, []);
  assert.equal(outcome.stop, null);
});

test("should end the plan ready with no question when the user left the kept item of a shape run as a question to the author", () => {
  // given
  const given = writeTheResults(SECTION_OF_THE_KEPT_ITEM);

  // when
  const finish = runTheFinish(given);

  // then
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  assert.equal(readThePlanLine(finish), `plan 1 ready ${given.resultsFolder}`);
  assert.deepEqual(readOutcome(given.resultsFolder).questions, []);
});

test("should pass a question to the author on an item to consider of a shape run on as a consideration of a ready plan in autonomous mode", () => {
  // given
  const given = writeTheResults(SECTION_OF_AN_ITEM_TO_CONSIDER);

  // when
  const check = runTheCheck(given, ["--autonomous"]);
  const finish = runTheFinish(given, ["--autonomous"]);

  // then
  assert.doesNotMatch(check.stdout, /reason-not-autonomous/);
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  assert.equal(readThePlanLine(finish), `plan 1 ready ${given.resultsFolder}`);
  const outcome = readOutcome(given.resultsFolder);
  assert.deepEqual(outcome.questions, []);
  assert.deepEqual(outcome.considerations, [{ ...THE_SHAPE_QUESTION, check: null }]);
});

test("should still report a reason class the designer gave outside the checked classes on a kept item of a shape run in autonomous mode", () => {
  // given
  const given = writeTheResults(SECTION_OF_THE_KEPT_ITEM);
  const model = JSON.parse(fs.readFileSync(given.modelPath, "utf8"));
  model.decisions.findings[0].reason = "fix apart";
  fs.writeFileSync(given.modelPath, JSON.stringify(model));

  // when
  const check = runTheCheck(given, ["--autonomous"]);

  // then
  assert.match(check.stdout, /^defect\treason-not-autonomous\t[^\t]*\tthe item 1 of shape run 1 takes fix apart, /m);
});
