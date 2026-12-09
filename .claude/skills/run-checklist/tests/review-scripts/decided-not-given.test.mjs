import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";
import { DesignModel } from "../../../../../plugins/laminar/skills/design/scripts/model/DesignModel.mjs";
import { findDecidedNotGivenDefects } from "../../../../../plugins/laminar/skills/design/scripts/check/DecidedNotGiven.mjs";
import { createFindingCheckKey } from "../../../../../plugins/laminar/skills/design/scripts/plan/DecidedList.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const CHECK_SCRIPT = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts/checkDesign.mjs");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const SHIPMENT_ID = { name: "shipmentId", type: "String" };

const OPERATOR = "the operator of the measure";

const createShapeModel = () => new DesignModel({
  version: 1,
  folders: [],
  classes: [
    { file: "src/main/java/com/example/shop/api/ApiForShipments.java", kindWord: "interface", name: "ApiForShipments", zone: "api", methods: [{ visibility: "public", name: "dispatchShipment", parameters: [SHIPMENT_ID], returns: "Shipment" }] },
    { file: "src/main/java/com/example/shop/domain/ShipmentDesk.java", kindWord: "class", name: "ShipmentDesk", zone: "domain", implements: ["ApiForShipments"], methods: [{ visibility: "public", name: "dispatchShipment", parameters: [SHIPMENT_ID], returns: "Shipment" }] },
  ],
  decisions: {},
});

const createItem = (number, displayName, check) => ({ number, findings: [{ index: number - 1, displayName, check }] });

const createShapeRuns = items => [{ number: 1, run: { items }, shapeModel: createShapeModel() }];

const createDecided = (displayName, check, decidedBy = OPERATOR) => ({ displayName, check, reason: "fix apart", says: "the measure fixes it apart", decidedBy });

const createModel = findings => ({ decisions: { findings } });

const createCarried = (run, number, decidedBy = OPERATOR) => ({ ...(run === undefined ? {} : { run }), number, reason: "fix apart", says: "the measure fixes it apart", decidedBy });

const readCodes = defects => defects.map(defect => `${defect.code} ${defect.name}`);

test("should report decided-not-given when a shape-run object carries the decidedBy of the decided list on a key the list does not name", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk", "S5"), createItem(2, "ShipmentDesk", "S2")]);
  const decided = [createDecided("ShipmentDesk", "S5")];

  // when
  const defects = findDecidedNotGivenDefects(createModel([createCarried(1, 1), createCarried(1, 2)]), decided, { shapeRuns });

  // then
  assert.deepEqual(readCodes(defects), ["decided-not-given ShipmentDesk"]);
  assert.match(defects[0].sentence, /^the item 2 of shape run 1 carries decidedBy the operator of the measure, and the decided list gives no object with that decidedBy on ShipmentDesk with the check S2;/);
});

test("should report decided-not-given when the decided list names the key with another decidedBy than the object carries", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk", "S5")]);
  const decided = [createDecided("ShipmentDesk", "S5", "the plan of the task"), createDecided("ShipmentDesk", "S2")];

  // when
  const defects = findDecidedNotGivenDefects(createModel([createCarried(1, 1)]), decided, { shapeRuns });

  // then
  assert.deepEqual(readCodes(defects), ["decided-not-given ShipmentDesk"]);
});

test("should accept a shape-run object when the decided list gives its key through the api method the method implements", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk#dispatchShipment", "S2")]);
  const decided = [createDecided("ApiForShipments#dispatchShipment", "S2")];

  // when
  const defects = findDecidedNotGivenDefects(createModel([createCarried(1, 1)]), decided, { shapeRuns });

  // then
  assert.deepEqual(defects, []);
});

test("should accept a decidedBy that no object of the decided list and no decision of the run carries when the user decided the item", () => {
  // given
  const shapeRuns = createShapeRuns([createItem(1, "ShipmentDesk", "S2")]);
  const decided = [createDecided("ShipmentDesk", "S5")];

  // when
  const defects = findDecidedNotGivenDefects(createModel([createCarried(1, 1, "user")]), decided, { shapeRuns });

  // then
  assert.deepEqual(defects, []);
});

const createInputRun = (items, decidedBy = "") => ({ items, decidedFindings: decidedBy ? [{ index: 99, displayName: "Invoice", check: "S1", decidedBy }] : [], changedSinceFindings: [] });

test("should report decided-not-given when an input-run object carries the decidedBy of a decision of the run on an item the decided list does not decide", () => {
  // given
  const inputRun = createInputRun([createItem(1, "ShipmentDesk", "S5")], "the earlier ruling");

  // when
  const defects = findDecidedNotGivenDefects(createModel([createCarried(undefined, 1, "the earlier ruling")]), [], { inputRun });

  // then
  assert.deepEqual(readCodes(defects), ["decided-not-given ShipmentDesk"]);
  assert.match(defects[0].sentence, /^the item 1 carries decidedBy the earlier ruling,/);
});

test("should accept an input-run object when the decided list resolved on the run decides its check with the same decidedBy", () => {
  // given
  const item = createItem(1, "ShipmentDesk", "S5");
  const inputRun = createInputRun([item]);
  const decisionOfFindingCheckMap = new Map([[createFindingCheckKey(item.findings[0], "S5"), { reason: "fix apart", says: "the measure fixes it apart", decidedBy: OPERATOR }]]);

  // when
  const defects = findDecidedNotGivenDefects(createModel([createCarried(undefined, 1)]), [createDecided("ShipmentDesk", "S5")], { inputRun, decisionOfFindingCheckMap });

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
  const resultsFolder = createTemporaryFolder("decided-not-given-");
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
  fs.writeFileSync(decidedPath, JSON.stringify([{ ...createDecided("PartsCatalogue", "S5"), reason: "question to the author" }]));
  return { modelPath, decidedPath, shapeReviewPath: path.join(runFolder, "review.md") };
};

const runTheCheck = ({ modelPath, decidedPath, shapeReviewPath }) => spawnSync(process.execPath, [CHECK_SCRIPT, "--model", modelPath, "--decided", decidedPath, "--shape-review", shapeReviewPath], { encoding: "utf8" });

test("should print the defect decided-not-given and exit 1 when the designer copies the decided reason of the list onto another shape-run item", () => {
  // given
  const carried = { reason: "question to the author", says: "the measure fixes it apart", decidedBy: OPERATOR };
  const given = writeTheResults([{ run: 3, number: 1, openAfterCeiling: "move the part count out", ...carried }, { run: 3, number: 2, ...carried }]);

  // when
  const run = runTheCheck(given);

  // then
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(run.stdout, /^defect\tdecided-not-given\tRepairDesk\tthe item 1 of shape run 3 carries decidedBy the operator of the measure, and the decided list gives no object with that decidedBy on RepairDesk with the check S5;/m);
  assert.doesNotMatch(run.stdout, /decided-not-given\tPartsCatalogue/);
});
