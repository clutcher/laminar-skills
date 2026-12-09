import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";
import { DesignModel } from "../../../../../plugins/laminar/skills/design/scripts/model/DesignModel.mjs";
import { findDecidedKeyLeftOpenDefects } from "../../../../../plugins/laminar/skills/design/scripts/check/DecidedKeysLeftOpen.mjs";
import { findDecidedNotGivenDefects } from "../../../../../plugins/laminar/skills/design/scripts/check/DecidedNotGiven.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const CHECK_SCRIPT = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts/checkDesign.mjs");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const SHIPMENT_ID = { name: "shipmentId", type: "String" };

const OPERATOR = "the operator of the measure";

const DOES_NOT_CLOSE = "each move keeps the carrier in the answer of the dispatch";

const createShapeModel = () => new DesignModel({
  version: 1,
  folders: [],
  classes: [
    { file: "src/main/java/com/example/shop/api/ApiForShipments.java", kindWord: "interface", name: "ApiForShipments", zone: "api", methods: [{ visibility: "public", name: "dispatchShipment", parameters: [SHIPMENT_ID], returns: "Shipment" }] },
    { file: "src/main/java/com/example/shop/domain/ShipmentDesk.java", kindWord: "class", name: "ShipmentDesk", zone: "domain", implements: ["ApiForShipments"], methods: [{ visibility: "public", name: "dispatchShipment", parameters: [SHIPMENT_ID], returns: "Shipment" }] },
  ],
  decisions: {},
});

const createItem = (number, displayName, check, scale = "class") => ({ number, findings: [{ index: number - 1, displayName, check, scale }] });

const createShapeRuns = items => [{ number: 3, run: { items }, shapeModel: createShapeModel() }];

const createDecided = (displayName, check) => ({ displayName, check, reason: "fix apart", says: "the measure fixes it apart", decidedBy: OPERATOR });

const createModel = findings => ({ decisions: { findings } });

const readCodes = defects => defects.map(defect => `${defect.code} ${defect.name}`);

test("should report decided-key-left-open when an item that does not close holds a key the decided list decides", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk.DispatchResult", "S5")]);
  const decided = [createDecided("ShipmentDesk.DispatchResult", "S5")];

  // when
  const defects = findDecidedKeyLeftOpenDefects(createModel([{ run: 3, number: 1, doesNotClose: DOES_NOT_CLOSE }]), decided, { shapeRuns });

  // then
  assert.deepEqual(readCodes(defects), ["decided-key-left-open ShipmentDesk.DispatchResult"]);
  assert.equal(defects[0].sentence, "the item 1 of shape run 3 holds doesNotClose on ShipmentDesk.DispatchResult with the check S5, and the decided list already decides that finding as fix apart by the operator of the measure, so the plan may not end on it; write that reason, its says and its decidedBy on the object of the item in place of doesNotClose");
});

test("should report decided-key-left-open when a shape question holds a key the decided list decides through the api method the method implements", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk#dispatchShipment", "S2", "method")]);
  const decided = [createDecided("ApiForShipments#dispatchShipment", "S2")];
  const question = { run: 3, number: 1, reason: "question to the author", says: "a rename of the dispatch did not close it" };

  // when
  const defects = findDecidedKeyLeftOpenDefects(createModel([question]), decided, { shapeRuns });

  // then
  assert.deepEqual(readCodes(defects), ["decided-key-left-open ShipmentDesk#dispatchShipment"]);
  assert.match(defects[0].sentence, /^the item 1 of shape run 3 holds question to the author on ShipmentDesk#dispatchShipment with the check S2, and the decided list already decides that finding as fix apart by the operator of the measure,.* in place of question to the author$/);
});

test("should report decided-key-left-open when a reach key of the decided list names the key of an item that does not close", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk#dispatchShipment", "S5", "method")]);
  const decided = [{ ...createDecided("ShipmentDesk", "S5"), reach: [{ displayName: "ShipmentDesk#dispatchShipment", scale: "method" }] }];

  // when
  const defects = findDecidedKeyLeftOpenDefects(createModel([{ run: 3, number: 1, doesNotClose: DOES_NOT_CLOSE }]), decided, { shapeRuns });

  // then
  assert.deepEqual(readCodes(defects), ["decided-key-left-open ShipmentDesk#dispatchShipment"]);
});

test("should accept an item that does not close and a shape question when the decided list does not decide their keys", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk.DispatchResult", "S5"), createItem(2, "ShipmentDesk", "S5")]);
  const decided = [createDecided("ShipmentDesk.DispatchResult", "S2"), createDecided("ShipmentDesk#dispatchShipment", "S5")];
  const model = createModel([{ run: 3, number: 1, doesNotClose: DOES_NOT_CLOSE }, { run: 3, number: 2, reason: "question to the author", says: "a split of the desk did not close it" }]);

  // when
  const defects = findDecidedKeyLeftOpenDefects(model, decided, { shapeRuns });

  // then
  assert.deepEqual(defects, []);
});

test("should accept a shape-run object that carries the decision a reach key of the decided list gives its key", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk#dispatchShipment", "S5", "method")]);
  const decided = [{ ...createDecided("ShipmentDesk", "S5"), reach: [{ displayName: "ShipmentDesk#dispatchShipment", scale: "method" }] }];
  const carried = { run: 3, number: 1, reason: "fix apart", says: "the measure fixes it apart", decidedBy: OPERATOR };

  // when
  const defects = findDecidedNotGivenDefects(createModel([carried]), decided, { shapeRuns });

  // then
  assert.deepEqual(defects, []);
});

const SHAPE_REVIEW_TEXT = ["**Run** · shape mode", "## Simplicity", "### Production code", "1. Class `RepairDesk`", "   - Unnamed Part Failure: RepairDesk also counts parts.", "2. Class `PartsCatalogue`", "   - Unnamed Part Failure: PartsCatalogue also looks up the stock.", "## Limits", ""].join("\n");

const createShapeResult = displayName => ({
  ruleId: "S5", level: "warning", message: { text: `S5 on ${displayName}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: `src/main/java/com/example/workshop/${displayName}.java` }, region: { startLine: 3 } } }],
  properties: { abstraction: displayName, scale: "class", check: "S5", test_code: false },
});

// Shape run 3 keeps S5 on RepairDesk as item 1 and on PartsCatalogue as item 2; the decided list names only PartsCatalogue.
const writeTheResults = findings => {
  const resultsFolder = createTemporaryFolder("decided-key-left-open-");
  const model = JSON.parse(fs.readFileSync(FIXTURE, "utf8"));
  model.decisions.findings = findings;
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(model));
  const runFolder = path.join(resultsFolder, "shape-runs", "3");
  fs.mkdirSync(runFolder, { recursive: true });
  fs.writeFileSync(path.join(runFolder, "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  fs.writeFileSync(path.join(runFolder, "review.md"), SHAPE_REVIEW_TEXT);
  fs.writeFileSync(path.join(runFolder, "review.sarif"), JSON.stringify({ runs: [{ results: [createShapeResult("RepairDesk"), createShapeResult("PartsCatalogue")] }] }));
  const decidedPath = path.join(resultsFolder, "decided.json");
  fs.writeFileSync(decidedPath, JSON.stringify([createDecided("PartsCatalogue", "S5")]));
  return { modelPath, decidedPath, shapeReviewPath: path.join(runFolder, "review.md") };
};

const runTheCheck = ({ modelPath, decidedPath, shapeReviewPath }) => spawnSync(process.execPath, [CHECK_SCRIPT, "--model", modelPath, "--decided", decidedPath, "--shape-review", shapeReviewPath, "--autonomous"], { encoding: "utf8" });

test("should print the defect decided-key-left-open and exit 1 when the designer leaves a decided shape-run item as a question to the author", () => {
  // given
  const asked = { reason: "question to the author", says: "a split of the catalogue did not close it" };
  const given = writeTheResults([{ run: 3, number: 1, ...asked }, { run: 3, number: 2, ...asked }]);

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(run.stdout, /^defect\tdecided-key-left-open\tPartsCatalogue\tthe item 2 of shape run 3 holds question to the author on PartsCatalogue with the check S5, and the decided list already decides that finding as fix apart by the operator of the measure,/m);
  assert.doesNotMatch(run.stdout, /decided-key-left-open\tRepairDesk/);
});
