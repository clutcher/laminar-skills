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

const LOOKUP_KEY = "PartsCatalogue";

const SHOWN_BY_THE_CODE = "shown by the code";

const WHAT_THE_CODE_SHOWS = "RepairDesk#finishJob is the 1 caller, and it looks up parts only for the job it finishes, so the confirming condition of the item holds and the lookup belongs";

const DESK_FILE = "src/main/java/com/example/workshop/repair/RepairDesk.java";

const EVIDENCE_IN_THE_MODEL = Object.freeze({ file: DESK_FILE, member: "finishJob" });

const FILE_OUTSIDE_THE_MODEL = "src/main/java/com/example/workshop/parts/PartsFeedReader.java";

const SECTION_OF_THE_KEPT_ITEM = "## Simplicity";

const readTheFixture = () => JSON.parse(fs.readFileSync(FIXTURE, "utf8"));

const answerEveryQuestion = model => {
  for (const question of model.decisions.questions) question.answer = { option: question.options[0].name, by: "user" };
};

const createShapeResult = check => ({
  ruleId: check, level: "warning", message: { text: `${check} on ${LOOKUP_KEY}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: `src/main/java/com/example/workshop/parts/${LOOKUP_KEY}.java` }, region: { startLine: 3 } } }],
  properties: { abstraction: LOOKUP_KEY, scale: "class", check, test_code: false },
});

const REVIEW_TEXT = ["**Run** · shape mode", SECTION_OF_THE_KEPT_ITEM, "### Production code", `1. Class \`${LOOKUP_KEY}\``, `   - Unnamed Part Failure: ${LOOKUP_KEY} also looks up the stock.`, "   - Confidence: Low. To confirm: the callers of the lookup. If they only look up the parts of 1 job, it belongs.", "## Limits", ""].join("\n");

// 1 results folder with 1 shape run that keeps 1 item on PartsCatalogue, and a model whose only object of decisions.findings is the given one.
const writeTheResults = finding => {
  const resultsFolder = createTemporaryFolder("design-shown-by-the-code-");
  const runFolder = path.join(resultsFolder, "shape-runs", "1");
  fs.mkdirSync(runFolder, { recursive: true });
  fs.writeFileSync(path.join(runFolder, "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  fs.writeFileSync(path.join(runFolder, "review.md"), REVIEW_TEXT);
  fs.writeFileSync(path.join(runFolder, "review.sarif"), JSON.stringify({ runs: [{ results: [createShapeResult("S5")] }] }));
  fs.writeFileSync(path.join(runFolder, "shape-model.json"), JSON.stringify(readTheFixture()));
  const model = readTheFixture();
  answerEveryQuestion(model);
  model.decisions.findings = [finding];
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(model));
  return { resultsFolder, modelPath, shapeReviewArguments: ["--shape-review", path.join(runFolder, "review.md")] };
};

const createShownFinding = shownBy => ({ run: 1, number: 1, reason: SHOWN_BY_THE_CODE, says: WHAT_THE_CODE_SHOWS, ...(shownBy === undefined ? {} : { shownBy }) });

const runTheCheck = (given, extraArguments = []) => spawnSync(process.execPath, [path.join(SCRIPTS, "checkDesign.mjs"), "--model", given.modelPath, ...given.shapeReviewArguments, ...extraArguments], { encoding: "utf8" });

const runTheFinish = (given, extraArguments = []) => spawnSync(process.execPath, [path.join(SCRIPTS, "finishModel.mjs"), "--model", given.modelPath, "--results", given.resultsFolder, ...given.shapeReviewArguments, ...extraArguments], { encoding: "utf8" });

const readOutcome = resultsFolder => JSON.parse(fs.readFileSync(path.join(resultsFolder, "plans/1/outcome.json"), "utf8"));

const readThePlanLine = run => run.stdout.trimEnd().split("\n").at(-1);

const listUnprovenLines = run => run.stdout.split("\n").filter(line => line.includes("shown-by-the-code-unproven"));

// A repository folder that holds 1 file outside the model, with the given text.
const writeTheRepository = text => {
  const repositoryRoot = createTemporaryFolder("design-shown-by-the-code-repository-");
  fs.mkdirSync(path.join(repositoryRoot, path.dirname(FILE_OUTSIDE_THE_MODEL)), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, FILE_OUTSIDE_THE_MODEL), text);
  return repositoryRoot;
};

test("should end the plan ready in autonomous mode when a kept item of a shape run is shown by a member of the model", () => {
  // given
  const given = writeTheResults(createShownFinding([EVIDENCE_IN_THE_MODEL]));
  acceptEveryItemOfTheAnswerCheck(given.resultsFolder, writeTheRepository("class PartsFeedReader {}\n"));

  // when
  const check = runTheCheck(given, ["--autonomous"]);
  const finish = runTheFinish(given, ["--autonomous"]);

  // then
  assert.doesNotMatch(check.stdout, /reason-not-autonomous|shown-by-the-code-unproven/);
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  assert.equal(readThePlanLine(finish), `plan 1 ready ${given.resultsFolder}`);
  assert.deepEqual(readOutcome(given.resultsFolder).questions, []);
  assert.match(fs.readFileSync(path.join(given.resultsFolder, "design.md"), "utf8"), /left, shown by the code: .*; shown by `finishJob` in `src\/main\/java\/com\/example\/workshop\/repair\/RepairDesk\.java`/);
});

test("should accept a kept item of a shape run shown by an answered question of the model", () => {
  // given
  const given = writeTheResults(createShownFinding([{ question: "finish-response" }]));

  // when
  const check = runTheCheck(given, ["--autonomous"]);

  // then
  assert.deepEqual(listUnprovenLines(check), []);
});

test("should report a kept item of a shape run shown by the code that names no evidence", () => {
  // given
  const given = writeTheResults(createShownFinding(undefined));

  // when
  const check = runTheCheck(given);

  // then
  assert.match(check.stdout, /^defect\tshown-by-the-code-unproven\t[^\t]*\tthe item 1 of shape run 1 names no evidence under shownBy, /m);
});

test("should report evidence that names a question the model does not answer", () => {
  // given
  const given = writeTheResults(createShownFinding([{ question: "no-such-question" }]));

  // when
  const check = runTheCheck(given);

  // then
  assert.match(check.stdout, /\tthe question no-such-question is no answered question of the model, /);
});

test("should report an item of the input run folder left as shown by the code", () => {
  // given
  const given = writeTheResults({ ...createShownFinding([EVIDENCE_IN_THE_MODEL]), run: undefined });

  // when
  const check = runTheCheck(given);

  // then
  assert.match(check.stdout, /\tthe item 1 is no item of a shape run, /);
});

test("should report shownBy on a finding with another reason class", () => {
  // given
  const given = writeTheResults({ run: 1, number: 1, reason: "question to the author", says: WHAT_THE_CODE_SHOWS, shownBy: [EVIDENCE_IN_THE_MODEL] });

  // when
  const check = runTheCheck(given);

  // then
  assert.match(check.stdout, /\tthe item 1 of shape run 1 holds shownBy, and only the reason class shown by the code takes it/);
});

test("should accept evidence outside the model whose file holds the member in the current tree", () => {
  // given
  const given = writeTheResults(createShownFinding([{ file: FILE_OUTSIDE_THE_MODEL, member: "readPartsOfJob" }]));
  const repositoryRoot = writeTheRepository("class PartsFeedReader {\n  void readPartsOfJob() {}\n}\n");

  // when
  const check = runTheCheck(given, ["--repo", repositoryRoot]);

  // then
  assert.deepEqual(listUnprovenLines(check), []);
});

test("should report evidence outside the model whose file does not hold the member in the current tree", () => {
  // given
  const given = writeTheResults(createShownFinding([{ file: FILE_OUTSIDE_THE_MODEL, member: "readPartsOfJob" }]));
  const repositoryRoot = writeTheRepository("class PartsFeedReader {\n  void readFeed() {}\n}\n");

  // when
  const check = runTheCheck(given, ["--repo", repositoryRoot]);

  // then
  assert.match(check.stdout, /\tthe file src\/main\/java\/com\/example\/workshop\/parts\/PartsFeedReader\.java holds no readPartsOfJob in the current tree or in the model, /);
});
