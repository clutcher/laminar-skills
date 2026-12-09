import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";
import { DesignModel } from "../../../../../plugins/laminar/skills/design/scripts/model/DesignModel.mjs";
import { resolveDecidedListOnShapeRuns } from "../../../../../plugins/laminar/skills/design/scripts/plan/DecidedList.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const FINISH_SCRIPT = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts/finishModel.mjs");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const SHIPMENT_ID = { name: "shipmentId", type: "String" };

const createShapeModel = ({ dispatchParameters = [SHIPMENT_ID], interfaceZone = "api" } = {}) => new DesignModel({
  version: 1,
  folders: [],
  classes: [
    { file: `src/main/java/com/example/shop/${interfaceZone}/ApiForShipments.java`, kindWord: "interface", name: "ApiForShipments", zone: interfaceZone, methods: [{ visibility: "public", name: "dispatchShipment", parameters: [SHIPMENT_ID], returns: "Shipment" }] },
    { file: "src/main/java/com/example/shop/domain/ShipmentDesk.java", kindWord: "class", name: "ShipmentDesk", zone: "domain", implements: ["ApiForShipments"], methods: [{ visibility: "public", name: "dispatchShipment", parameters: dispatchParameters, returns: "Shipment" }, { visibility: "public", name: "cancelShipment", parameters: [SHIPMENT_ID], returns: "void" }] },
  ],
  decisions: {},
});

const createItem = (number, displayName, check) => ({ number, findings: [{ index: number - 1, displayName, check }] });

const createShapeRuns = (items, shapeModel = createShapeModel()) => [{ number: 1, run: { items }, shapeModel }];

const createDecision = (displayName, check) => ({ displayName, check, reason: "question to the author", says: "the plan of the task puts the dispatch mail inside the dispatch", decidedBy: "the plan of the task" });

const resolveTheList = (decided, shapeRuns) => resolveDecidedListOnShapeRuns({ round: null, decided }, shapeRuns);

test("should decide the item of the implementer through its interface method when the decided key names the api method it implements", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk#dispatchShipment", "S2")]);

  // when
  const resolved = resolveTheList([createDecision("ApiForShipments#dispatchShipment", "S2")], shapeRuns);

  // then
  assert.deepEqual(resolved.decidedShapeItems.map(({ decision, ...shapeItem }) => shapeItem), [{ shapeRun: 1, number: 1, check: "S2", displayName: "ShipmentDesk#dispatchShipment", decidedThrough: "ApiForShipments#dispatchShipment" }]);
  assert.deepEqual(resolved.decidedKeysNotRaised, []);
});

test("should not decide another method of the implementing class when the decided key names the api method", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk#cancelShipment", "S2")]);

  // when
  const resolved = resolveTheList([createDecision("ApiForShipments#dispatchShipment", "S2")], shapeRuns);

  // then
  assert.deepEqual(resolved.decidedShapeItems, []);
  assert.deepEqual(resolved.decidedKeysNotRaised, [{ displayName: "ApiForShipments#dispatchShipment", check: "S2" }]);
});

test("should not decide the implementer item of another check than the check the decided key holds", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk#dispatchShipment", "S5")]);

  // when
  const resolved = resolveTheList([createDecision("ApiForShipments#dispatchShipment", "S2")], shapeRuns);

  // then
  assert.deepEqual(resolved.decidedShapeItems, []);
});

test("should not decide a method of the same name with other parameters than the api method", () => {
  // given
  const shapeModel = createShapeModel({ dispatchParameters: [SHIPMENT_ID, { name: "carrierId", type: "String" }] });
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk#dispatchShipment", "S2")], shapeModel);

  // when
  const resolved = resolveTheList([createDecision("ApiForShipments#dispatchShipment", "S2")], shapeRuns);

  // then
  assert.deepEqual(resolved.decidedShapeItems, []);
});

test("should not decide the implementer through an interface outside api and spi", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk#dispatchShipment", "S2")], createShapeModel({ interfaceZone: "domain" }));

  // when
  const resolved = resolveTheList([createDecision("ApiForShipments#dispatchShipment", "S2")], shapeRuns);

  // then
  assert.deepEqual(resolved.decidedShapeItems, []);
});

test("should keep the decision of a key the list names on the implementer itself over the decision through its interface method", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk#dispatchShipment", "S2")]);
  const ownDecision = { ...createDecision("ShipmentDesk#dispatchShipment", "S2"), reason: "outside the change" };

  // when
  const resolved = resolveTheList([createDecision("ApiForShipments#dispatchShipment", "S2"), ownDecision], shapeRuns);

  // then
  assert.equal(resolved.decidedShapeItems.length, 1);
  assert.equal(resolved.decidedShapeItems[0].decidedThrough, undefined);
  assert.equal(resolved.decidedShapeItems[0].decision.reason, "outside the change");
});

// Shape run 3 keeps S2 on RepairDesk#openJob as item 1, which implements ApiForOpeningJobs#openJob of the fixture, and on RepairDesk#finishJob as item 2; the run folder holds no shape model, so the finish reads the design model.
const SHAPE_REVIEW_TEXT = ["**Run** · shape mode", "## Simplicity", "### Production code", "1. Method `openJob` in `RepairDesk`", "   - Prediction Failure: openJob also sends the opened text.", "2. Method `finishJob` in `RepairDesk`", "   - Prediction Failure: finishJob also prices the work.", "## Limits", ""].join("\n");

const createShapeResult = (displayName, line) => ({
  ruleId: "S2", level: "warning", message: { text: `S2 on ${displayName}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: "src/main/java/com/example/workshop/repair/RepairDesk.java" }, region: { startLine: line } } }],
  properties: { abstraction: displayName, scale: "method", check: "S2", test_code: false },
});

const OPENING_DECISION = { displayName: "ApiForOpeningJobs#openJob", check: "S2", reason: "question to the author", says: "the plan of the task sends the opened text inside the opening", decidedBy: "the plan of the task" };

const FINISH_CLOSED = { run: 3, number: 2, closedBy: "finishJob names the pricing" };

const writeTheResults = changeTheModel => {
  const resultsFolder = createTemporaryFolder("decided-through-");
  const given = JSON.parse(fs.readFileSync(FIXTURE, "utf8"));
  for (const question of given.decisions.questions) question.answer = { option: question.options[0].name, by: "user" };
  changeTheModel(given);
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(given));
  const runFolder = path.join(resultsFolder, "shape-runs", "3");
  fs.mkdirSync(runFolder, { recursive: true });
  fs.writeFileSync(path.join(runFolder, "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  fs.writeFileSync(path.join(runFolder, "review.md"), SHAPE_REVIEW_TEXT);
  fs.writeFileSync(path.join(runFolder, "review.sarif"), JSON.stringify({ runs: [{ results: [createShapeResult("RepairDesk#openJob", 12), createShapeResult("RepairDesk#finishJob", 30)] }] }));
  const decidedPath = path.join(resultsFolder, "decided.json");
  fs.writeFileSync(decidedPath, JSON.stringify([OPENING_DECISION]));
  return { resultsFolder, modelPath, decidedPath, shapeReviewPath: path.join(runFolder, "review.md") };
};

const runTheFinish = ({ resultsFolder, modelPath, decidedPath, shapeReviewPath }) => spawnSync(process.execPath, [FINISH_SCRIPT, "--model", modelPath, "--results", resultsFolder, "--decided", decidedPath, "--shape-review", shapeReviewPath], { encoding: "utf8" });

test("should list the implementer item as decided through its interface method in the outcome and print its line when the model carries the decision", () => {
  // given
  const { displayName, check, ...decision } = OPENING_DECISION;
  const given = writeTheResults(model => { model.decisions.findings = [{ run: 3, number: 1, ...decision }, FINISH_CLOSED]; });

  // when
  const run = runTheFinish(given);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /^decided through interface method\tRepairDesk#openJob\tS2\tApiForOpeningJobs#openJob\tshape run 3, item 1 on RepairDesk#openJob, which implements ApiForOpeningJobs#openJob, is decided by the finding key ApiForOpeningJobs#openJob with the check S2$/m);
  assert.match(run.stdout, /^RESULT \{.*"decidedThroughInterfaceMethod":1\}$/m);
  const outcome = JSON.parse(fs.readFileSync(path.join(given.resultsFolder, "plans/1/outcome.json"), "utf8"));
  assert.deepEqual(outcome.decidedThroughInterfaceMethod, [{ run: 3, number: 1, displayName: "RepairDesk#openJob", check: "S2", decidedThrough: "ApiForOpeningJobs#openJob" }]);
  assert.deepEqual(outcome.decidedKeysNotRaised, []);
});

test("should stop at the check with decided-not-carried when the implementer item decided through its interface method holds no reason", () => {
  // given
  const given = writeTheResults(model => { model.decisions.findings = [{ run: 3, number: 1, openAfterCeiling: "rename openJob to openJobAndSendText" }, FINISH_CLOSED]; });

  // when
  const run = runTheFinish(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(run.stdout, /^defect\tdecided-not-carried\tRepairDesk#openJob\tshape run 3, item 1 is decided as question to the author by the plan of the task through its interface method ApiForOpeningJobs#openJob, and its object of decisions.findings holds reason null/m);
});
