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

const FIRST_CHANGE = "moves the stock lookup out of PartsCatalogue into StockLedger";

const SECOND_CHANGE = "gives PartsCatalogue only the part lookup and StockLedger the count";

const WHY_IT_DOES_NOT_CLOSE = "each move carries the stock lookup with the part lookup, because the job reads both in 1 call";

const readTheFixture = () => JSON.parse(fs.readFileSync(FIXTURE, "utf8"));

// The questions of the fixture that stop a plan get an answer, so only the findings decide the outcome.
const answerEveryQuestion = model => {
  for (const question of model.decisions.questions) question.answer = { option: question.options[0].name, by: "user" };
};

const OTHER_CLASS = "RepairDesk";

const readFileOfTheClass = displayName => readTheFixture().classes.find(theClass => theClass.name === displayName).file;

const createShapeResult = (kept, check) => ({
  ruleId: check, level: "warning", message: { text: `${check} on ${kept.displayName}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: readFileOfTheClass(kept.displayName) }, region: { startLine: 3 } } }],
  properties: { abstraction: kept.displayName, scale: "class", check, test_code: false, ...(kept.toConsider ? { to_consider: true } : {}) },
});

const LEAD_OF_CHECK_MAP = Object.freeze({ S5: "Unnamed Part Failure", S2: "Prediction Failure" });

const writeTheItemLines = (kept, number) => [`${number}. Class \`${kept.displayName}\``, ...kept.checks.map(check => `   - ${LEAD_OF_CHECK_MAP[check]}: ${kept.displayName} also looks up the stock.`)];

// Each kept item takes its number from its place in the list, and an item to consider stands under its own heading.
const writeTheReviewText = keptItems => {
  const numberedItems = keptItems.map((kept, at) => ({ kept, number: at + 1 }));
  const toConsider = numberedItems.filter(({ kept }) => kept.toConsider);
  return ["**Run** · shape mode", "## Simplicity", "### Production code",
    ...numberedItems.filter(({ kept }) => !kept.toConsider).flatMap(({ kept, number }) => writeTheItemLines(kept, number)),
    ...(toConsider.length ? ["## To consider", ...toConsider.flatMap(({ kept, number }) => writeTheItemLines(kept, number))] : []),
    "## Limits", ""].join("\n");
};

// 1 shape run folder that keeps the given items, each a display name with its checks, and saves the tree it judged, whose class of the key the tree mark tells apart and whose other class the other mark tells apart.
const writeTheShapeRun = (resultsFolder, { run, kept: keptItems, treeMark, otherMark }) => {
  const runFolder = path.join(resultsFolder, "shape-runs", String(run));
  fs.mkdirSync(runFolder, { recursive: true });
  fs.writeFileSync(path.join(runFolder, "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  fs.writeFileSync(path.join(runFolder, "review.md"), writeTheReviewText(keptItems));
  fs.writeFileSync(path.join(runFolder, "review.sarif"), JSON.stringify({ runs: [{ results: keptItems.flatMap(kept => kept.checks.map(check => createShapeResult(kept, check))) }] }));
  const tree = readTheFixture();
  tree.classes.find(theClass => theClass.name === LOOKUP_KEY).represents = treeMark;
  if (otherMark) tree.classes.find(theClass => theClass.name === OTHER_CLASS).represents = otherMark;
  fs.writeFileSync(path.join(runFolder, "shape-model.json"), JSON.stringify(tree));
  return path.join(runFolder, "review.md");
};

const KEPT_LOOKUP = Object.freeze({ displayName: LOOKUP_KEY, checks: ["S5"] });

const THREE_KEEPS = Object.freeze([
  { run: 1, kept: [KEPT_LOOKUP], treeMark: "the tree of shape run 1" },
  { run: 2, kept: [KEPT_LOOKUP], treeMark: "the tree of shape run 2" },
  { run: 3, kept: [KEPT_LOOKUP], treeMark: "the tree of shape run 3" },
]);

const THE_PROVEN_FINDINGS = Object.freeze([
  { run: 1, number: 1, closedBy: FIRST_CHANGE },
  { run: 2, number: 1, closedBy: SECOND_CHANGE },
  { run: 3, number: 1, doesNotClose: WHY_IT_DOES_NOT_CLOSE },
]);

// A results folder with the shape runs and a model whose findings the test gives.
const writeTheResults = (shapeRuns, findings) => {
  const resultsFolder = createTemporaryFolder("design-does-not-close-");
  const reviewPaths = shapeRuns.map(shapeRun => writeTheShapeRun(resultsFolder, shapeRun));
  const model = readTheFixture();
  answerEveryQuestion(model);
  model.decisions.findings = findings.map(finding => ({ ...finding }));
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(model));
  return { resultsFolder, modelPath, shapeReviewArguments: reviewPaths.flatMap(reviewPath => ["--shape-review", reviewPath]) };
};

const runTheCheck = (given, extraArguments = []) => spawnSync(process.execPath, [path.join(SCRIPTS, "checkDesign.mjs"), "--model", given.modelPath, ...given.shapeReviewArguments, ...extraArguments], { encoding: "utf8" });

const runTheFinish = (given, extraArguments = []) => spawnSync(process.execPath, [path.join(SCRIPTS, "finishModel.mjs"), "--model", given.modelPath, "--results", given.resultsFolder, ...given.shapeReviewArguments, ...extraArguments], { encoding: "utf8" });

const readOutcome = resultsFolder => JSON.parse(fs.readFileSync(path.join(resultsFolder, "plans/1/outcome.json"), "utf8"));

const listLinesOfTheCode = (run, code) => run.stdout.split("\n").filter(line => line.split("\t")[1] === code);

const PROVEN_ITEM = Object.freeze({
  run: 3, number: 1, displayName: LOOKUP_KEY, check: "S5", says: WHY_IT_DOES_NOT_CLOSE,
  changesTried: [{ run: 1, number: 1, change: FIRST_CHANGE }, { run: 2, number: 1, change: SECOND_CHANGE }],
});

test("should end the plan with the outcome stop and the stop reason item-does-not-close when autonomous mode proves the item kept after 2 changes", () => {
  // given
  const given = writeTheResults(THREE_KEEPS, THE_PROVEN_FINDINGS);

  // when
  const run = runTheFinish(given, ["--autonomous"]);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /^question\titem-does-not-close\tshape run 3 item 1\tthe item 1 of shape run 3 keeps PartsCatalogue with the check S5 after 2 changes of the tree, shape run 1, item 1: moves the stock lookup/m);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 stop ${given.resultsFolder}`);
  const outcome = readOutcome(given.resultsFolder);
  assert.equal(outcome.outcome, "stop");
  assert.deepEqual(outcome.stop, { reason: "item-does-not-close", at: LOOKUP_KEY, says: WHY_IT_DOES_NOT_CLOSE });
  assert.deepEqual(outcome.doesNotClose, [PROVEN_ITEM]);
});

test("should end the plan with the outcome question and list the changes tried when the mode with a user proves the item kept after 2 changes", () => {
  // given
  const given = writeTheResults(THREE_KEEPS, THE_PROVEN_FINDINGS);

  // when
  const run = runTheFinish(given);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 question ${given.resultsFolder}`);
  const outcome = readOutcome(given.resultsFolder);
  assert.equal(outcome.stop, null);
  assert.deepEqual(outcome.doesNotClose, [PROVEN_ITEM]);
});

test("should end the plan ready when the user gave the item that does not close a reason with says and decidedBy", () => {
  // given
  const decided = { reason: "fix apart", says: "the stock lookup splits with the ledger change", decidedBy: "user" };
  const given = writeTheResults(THREE_KEEPS, [...THE_PROVEN_FINDINGS.slice(0, 2), { ...THE_PROVEN_FINDINGS[2], ...decided }]);

  // when
  const run = runTheFinish(given, ["--autonomous"]);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.doesNotMatch(run.stdout, /item-does-not-close/);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 ready ${given.resultsFolder}`);
  assert.deepEqual(readOutcome(given.resultsFolder).doesNotClose, []);
});

test("should report does-not-close-without-proof when an earlier shape run did not keep the finding key", () => {
  // given
  const given = writeTheResults([{ ...THREE_KEEPS[0], kept: [{ displayName: "RepairDesk", checks: ["S5"] }] }, THREE_KEEPS[1], THREE_KEEPS[2]], THE_PROVEN_FINDINGS);

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.deepEqual(listLinesOfTheCode(run, "does-not-close-without-proof"), ["defect\tdoes-not-close-without-proof\tshape run 3 item 1\tthe item 1 of shape run 3 holds doesNotClose, and shape run 1 did not keep PartsCatalogue with the check S5 outside an item to consider; change the tree for the item and run the next shape run"]);
});

test("should report does-not-close-without-proof when the object of an earlier shape run holds no change aimed at the item", () => {
  // given
  const given = writeTheResults(THREE_KEEPS, [{ run: 1, number: 1, reason: "outside the change", says: "the lookup stands in the base" }, ...THE_PROVEN_FINDINGS.slice(1)]);

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(listLinesOfTheCode(run, "does-not-close-without-proof")[0], /and the object of the item 1 of shape run 1 holds no closedBy, so no change of the tree was aimed at it;/);
});

test("should report does-not-close-without-proof when the next shape run judged the same tree", () => {
  // given
  const given = writeTheResults([THREE_KEEPS[0], { ...THREE_KEEPS[1], treeMark: THREE_KEEPS[0].treeMark }, THREE_KEEPS[2]], THE_PROVEN_FINDINGS);

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(listLinesOfTheCode(run, "does-not-close-without-proof")[0], /and shape run 2 judged the class PartsCatalogue as shape run 1 judged it, so the change of the item 1 of shape run 1 never reached the class PartsCatalogue;/);
});

test("should report does-not-close-without-proof when the item is not of the last shape run", () => {
  // given
  const given = writeTheResults([...THREE_KEEPS, { run: 4, kept: [{ displayName: OTHER_CLASS, checks: ["S5"] }], treeMark: "the tree of shape run 4" }], [...THE_PROVEN_FINDINGS, { run: 4, number: 1, closedBy: "RepairDesk names the count" }]);

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(listLinesOfTheCode(run, "does-not-close-without-proof")[0], /and shape run 4 is the last shape run, so the shape loop went on after shape run 3;/);
});

test("should report does-not-close-without-proof when fewer than 2 shape runs stand before the item", () => {
  // given
  const given = writeTheResults(THREE_KEEPS.slice(0, 2), [THE_PROVEN_FINDINGS[0], { ...THE_PROVEN_FINDINGS[2], run: 2 }]);

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(listLinesOfTheCode(run, "does-not-close-without-proof")[0], /and 1 shape run\(s\) stand before shape run 2, and the stop needs 2 changes tried/);
});

test("should report does-not-close-without-proof when the item holds 2 checks and the object names none", () => {
  // given
  const twoChecks = { displayName: LOOKUP_KEY, checks: ["S5", "S2"] };
  const given = writeTheResults(THREE_KEEPS.map(shapeRun => ({ ...shapeRun, kept: [twoChecks] })), THE_PROVEN_FINDINGS);

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(listLinesOfTheCode(run, "does-not-close-without-proof")[0], /and the item 1 of shape run 3 holds the checks S5, S2, so the object names the check that does not close;/);
});

test("should accept the item that does not close by the check of each object when the item holds 2 checks", () => {
  // given
  const twoChecks = { displayName: LOOKUP_KEY, checks: ["S5", "S2"] };
  const given = writeTheResults(THREE_KEEPS.map(shapeRun => ({ ...shapeRun, kept: [twoChecks] })), [...THE_PROVEN_FINDINGS.slice(0, 2), { ...THE_PROVEN_FINDINGS[2], check: "S2" }, { ...THE_PROVEN_FINDINGS[2], check: "S5" }]);

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.equal(listLinesOfTheCode(run, "item-does-not-close").length, 2);
  assert.deepEqual(listLinesOfTheCode(run, "does-not-close-without-proof"), []);
});

test("should report finding-closed-and-left when an object holds doesNotClose beside closedBy", () => {
  // given
  const given = writeTheResults(THREE_KEEPS, [...THE_PROVEN_FINDINGS.slice(0, 2), { ...THE_PROVEN_FINDINGS[2], closedBy: "moves it again" }]);

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.equal(listLinesOfTheCode(run, "finding-closed-and-left").length, 1);
});

test("should report proven-item-not-stopped when the last shape run keeps a proven item and its object holds no doesNotClose", () => {
  // given
  const given = writeTheResults(THREE_KEEPS, [...THE_PROVEN_FINDINGS.slice(0, 2), { run: 3, number: 1, closedBy: "moves the stock lookup a third time" }]);

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.deepEqual(listLinesOfTheCode(run, "proven-item-not-stopped"), [`defect\tproven-item-not-stopped\tshape run 3 item 1\tthe item 1 of shape run 3 keeps PartsCatalogue with the check S5 after 2 changes of the tree, shape run 1, item 1: ${FIRST_CHANGE}; shape run 2, item 1: ${SECOND_CHANGE}, so the plan ends with item-does-not-close: write doesNotClose on its object and run no further shape run on it, or outside the change where the cause of its claim stands in the base commit, or in the mode with a user ask the user with the changes tried`]);
});

test("should report proven-item-not-stopped when the last shape run keeps a proven item that has no object yet", () => {
  // given
  const given = writeTheResults(THREE_KEEPS, THE_PROVEN_FINDINGS.slice(0, 2));

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.equal(listLinesOfTheCode(run, "proven-item-not-stopped").length, 1);
});

test("should report proven-item-not-stopped with the later shape run when the loop went on over a proven item", () => {
  // given
  const shapeRuns = [...THREE_KEEPS, { run: 4, kept: [{ displayName: "RepairDesk", checks: ["S5"] }], treeMark: "the tree of shape run 4" }];
  const given = writeTheResults(shapeRuns, [...THE_PROVEN_FINDINGS.slice(0, 2), { run: 3, number: 1, closedBy: "moves the stock lookup a third time" }, { run: 4, number: 1, closedBy: "RepairDesk names the count" }]);

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(listLinesOfTheCode(run, "proven-item-not-stopped")[0], /\tthe item 1 of shape run 3 keeps PartsCatalogue with the check S5 after 2 changes of the tree, .*, and shape run 4 judged a later tree over it, so the plan ends with item-does-not-close/);
});

test("should report no proven-item-not-stopped when the user or the decided list gave the proven item a reason with says and decidedBy", () => {
  // given
  const given = writeTheResults(THREE_KEEPS, [...THE_PROVEN_FINDINGS.slice(0, 2), { run: 3, number: 1, reason: "fix apart", says: "the stock lookup splits later", decidedBy: "user" }]);

  // when
  const run = runTheCheck(given);

  // then
  assert.deepEqual(listLinesOfTheCode(run, "proven-item-not-stopped"), []);
});

test("should report no proven-item-not-stopped when the designer leaves the proven item outside the change", () => {
  // given
  const given = writeTheResults(THREE_KEEPS, [...THE_PROVEN_FINDINGS.slice(0, 2), { run: 3, number: 1, reason: "outside the change", says: "the stock lookup stands in PartsCatalogue as the base commit holds it" }]);

  // when
  const run = runTheCheck(given);

  // then
  assert.deepEqual(listLinesOfTheCode(run, "proven-item-not-stopped"), []);
  assert.deepEqual(listLinesOfTheCode(run, "item-does-not-close"), []);
});

test("should report no proven-item-not-stopped when the tree of the second change never reached the shape model", () => {
  // given
  const given = writeTheResults([THREE_KEEPS[0], THREE_KEEPS[1], { ...THREE_KEEPS[2], treeMark: THREE_KEEPS[1].treeMark }], [...THE_PROVEN_FINDINGS.slice(0, 2), { run: 3, number: 1, closedBy: "moves the stock lookup again" }]);

  // when
  const run = runTheCheck(given);

  // then
  assert.deepEqual(listLinesOfTheCode(run, "proven-item-not-stopped"), []);
});

const CONSIDERED_LOOKUP = Object.freeze({ displayName: LOOKUP_KEY, checks: ["S5"], toConsider: true });

const THREE_KEEPS_TO_CONSIDER = Object.freeze(THREE_KEEPS.map(shapeRun => ({ ...shapeRun, kept: [CONSIDERED_LOOKUP] })));

const QUESTION_OF_THE_ITEM_TO_CONSIDER = Object.freeze({ reason: "question to the author", says: "whether the stock lookup belongs to the parts catalogue is a question of the business, which no change of the tree answers" });

test("should end the plan ready with the item as a consideration when an item to consider stays kept in 3 shape runs", () => {
  // given
  const given = writeTheResults(THREE_KEEPS_TO_CONSIDER, [...THE_PROVEN_FINDINGS.slice(0, 2), { run: 3, number: 1, ...QUESTION_OF_THE_ITEM_TO_CONSIDER }]);

  // when
  const run = runTheFinish(given, ["--autonomous"]);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.doesNotMatch(run.stdout, /item-does-not-close|proven-item-not-stopped/);
  assert.equal(run.stdout.trimEnd().split("\n").at(-1), `plan 1 ready ${given.resultsFolder}`);
  const outcome = readOutcome(given.resultsFolder);
  assert.deepEqual(outcome.doesNotClose, []);
  assert.deepEqual(outcome.considerations.map(consideration => [consideration.run, consideration.number, consideration.displayName]), [[3, 1, LOOKUP_KEY]]);
});

test("should report no proven-item-not-stopped when an item to consider stays kept in 3 shape runs and its last object holds closedBy", () => {
  // given
  const given = writeTheResults(THREE_KEEPS_TO_CONSIDER, [...THE_PROVEN_FINDINGS.slice(0, 2), { run: 3, number: 1, closedBy: "moves the stock lookup a third time" }]);

  // when
  const run = runTheCheck(given);

  // then
  assert.deepEqual(listLinesOfTheCode(run, "proven-item-not-stopped"), []);
});

test("should report does-not-close-without-proof and ask for question to the author when an item to consider holds doesNotClose", () => {
  // given
  const given = writeTheResults(THREE_KEEPS_TO_CONSIDER, THE_PROVEN_FINDINGS);

  // when
  const run = runTheCheck(given, ["--autonomous"]);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.deepEqual(listLinesOfTheCode(run, "item-does-not-close"), []);
  assert.deepEqual(listLinesOfTheCode(run, "does-not-close-without-proof"), ["defect\tdoes-not-close-without-proof\tshape run 3 item 1\tthe item 1 of shape run 3 holds doesNotClose, and the item 1 of shape run 3 is an item to consider, which never ends the shape loop; give it the reason class question to the author in place of doesNotClose, so the plan passes it on as a consideration"]);
});

test("should report does-not-close-without-proof when only another class changed between the last 2 shape runs", () => {
  // given
  const shapeRuns = [THREE_KEEPS[0], { ...THREE_KEEPS[1], otherMark: "the other class of shape run 2" }, { ...THREE_KEEPS[2], treeMark: THREE_KEEPS[1].treeMark, otherMark: "the other class of shape run 3" }];
  const given = writeTheResults(shapeRuns, THE_PROVEN_FINDINGS);

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.deepEqual(listLinesOfTheCode(run, "item-does-not-close"), []);
  assert.match(listLinesOfTheCode(run, "does-not-close-without-proof")[0], /and shape run 3 judged the class PartsCatalogue as shape run 2 judged it, so the change of the item 1 of shape run 2 never reached the class PartsCatalogue;/);
});

const THREE_KEEPS_WITH_ANOTHER_ITEM = Object.freeze([THREE_KEEPS[0], THREE_KEEPS[1], { ...THREE_KEEPS[2], kept: [KEPT_LOOKUP, { displayName: OTHER_CLASS, checks: ["S2"] }] }]);

const UNJUDGED_CHANGE = Object.freeze({ run: 3, number: 2, closedBy: "RepairDesk names the stock count it reads" });

test("should report stop-with-unjudged-change when autonomous mode ends the plan on a proven item and the last shape run holds closedBy", () => {
  // given
  const given = writeTheResults(THREE_KEEPS_WITH_ANOTHER_ITEM, [...THE_PROVEN_FINDINGS, UNJUDGED_CHANGE]);

  // when
  const run = runTheCheck(given, ["--autonomous"]);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.deepEqual(listLinesOfTheCode(run, "stop-with-unjudged-change"), ["defect\tstop-with-unjudged-change\tshape run 3 item 2\tthe item 2 of shape run 3 holds closedBy, and the plan ends with the outcome stop, so no shape run judges that change; leave the change out of the model and keep the tree as shape run 3 judged it, or give the item a reason class with says"]);
});

test("should report no stop-with-unjudged-change when the mode with a user asks the user about the proven item", () => {
  // given
  const given = writeTheResults(THREE_KEEPS_WITH_ANOTHER_ITEM, [...THE_PROVEN_FINDINGS, UNJUDGED_CHANGE]);

  // when
  const run = runTheCheck(given);

  // then
  assert.deepEqual(listLinesOfTheCode(run, "stop-with-unjudged-change"), []);
});
