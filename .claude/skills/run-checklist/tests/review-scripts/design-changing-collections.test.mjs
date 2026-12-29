import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));
const { findChangingCollectionDefects } = await import(path.join(scripts, "check/ChangingCollections.mjs"));

const GREENHOUSE = "src/main/java/org/example/greenhouse/watering";

const LAST_WATERING_OF_BED_FIELD = { name: "lastWateringOfBedMap", type: "Map<String, Instant>" };

const createTheWateringPlanner = (kind, methods) => createDesignModel({
  version: 1,
  folders: [{ path: GREENHOUSE, kind: "modified", innerAbstractions: [{ name: "WateringPlanner.java", kind }] }],
  classes: [{ file: `${GREENHOUSE}/WateringPlanner.java`, kindWord: "class", name: "WateringPlanner", zone: "domain", does: "computes", exposed: true, fields: [LAST_WATERING_OF_BED_FIELD], methods }],
  decisions: {},
});

test("should report no case when only a method marked unchanged with no body uses the map of a modified computing class", () => {
  // given
  const refuseRepeatedWatering = { visibility: "public", name: "refuseRepeatedWatering", parameters: [{ name: "bed", type: "String" }], returns: "void", unchanged: true, uses: ["lastWateringOfBedMap"] };
  const model = createTheWateringPlanner("modified", [refuseRepeatedWatering]);

  // when
  const defects = findChangingCollectionDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when a method of a modified computing class puts into its map", () => {
  // given
  const recordWatering = { visibility: "public", name: "recordWatering", parameters: [{ name: "bed", type: "String" }, { name: "at", type: "Instant" }], returns: "void", body: "lastWateringOfBedMap.put(bed, at);" };
  const model = createTheWateringPlanner("modified", [recordWatering]);

  // when
  const defects = findChangingCollectionDefects(model);

  // then
  assert.deepEqual(defects.map(defect => defect.sentence), ["WateringPlanner is a modified computing class of the domain zone whose field lastWateringOfBedMap holds a changing collection: recordWatering changes its content, so the same inputs can give other outputs; keep what a call has seen in a parameter or a local of that call (designing.md §3), or answer under scriptCases with why the collection is filled once and then only read"]);
});

test("should report no case when the computing class is unchanged", () => {
  // given
  const recordWatering = { visibility: "public", name: "recordWatering", parameters: [{ name: "bed", type: "String" }], returns: "void", unchanged: true, uses: ["lastWateringOfBedMap"] };
  const model = createTheWateringPlanner("unchanged", [recordWatering]);

  // when
  const defects = findChangingCollectionDefects(model);

  // then
  assert.deepEqual(defects, []);
});

const SEED_TRAYS_FIELD = { name: "seedTrays", type: "List<SeedTray>" };

const createTheBench = (represents, methods) => createDesignModel({
  version: 1,
  folders: [{ path: GREENHOUSE, kind: "modified", innerAbstractions: [{ name: "PottingBench.java", kind: "created" }] }],
  classes: [{ file: `${GREENHOUSE}/PottingBench.java`, kindWord: "class", name: "PottingBench", zone: "domain", does: "computes", represents, exposed: true, fields: [SEED_TRAYS_FIELD], methods }],
  decisions: {},
});

const PLACE_TRAY_WITH_A_LIMIT = { visibility: "public", name: "placeTray", parameters: [{ name: "tray", type: "SeedTray" }], returns: "void", body: "if (seedTrays.size() >= MAX_TRAYS) throw new BenchFullException();\nseedTrays.add(tray);" };

test("should report no case when a domain object refuses a change of its collection by a rule", () => {
  // given
  const model = createTheBench("domain object", [PLACE_TRAY_WITH_A_LIMIT]);

  // when
  const defects = findChangingCollectionDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when a domain object refuses a change of its collection by a require of Kotlin", () => {
  // given
  const placeTray = { visibility: "public", name: "placeTray", parameters: [{ name: "tray", type: "SeedTray" }], returns: "Unit", body: "require(tray !in seedTrays) { \"placed\" }\nseedTrays.add(tray)" };
  const model = createTheBench("domain object", [placeTray]);

  // when
  const defects = findChangingCollectionDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when a domain object changes its collection with no refusal", () => {
  // given
  const placeTray = { visibility: "public", name: "placeTray", parameters: [{ name: "tray", type: "SeedTray" }], returns: "void", body: "seedTrays.add(tray);" };
  const model = createTheBench("domain object", [placeTray]);

  // when
  const defects = findChangingCollectionDefects(model);

  // then
  assert.deepEqual(defects.map(defect => defect.code), ["computation-holds-a-changing-collection"]);
});

test("should report a recheck case when a class marked work refuses a change of its collection by a rule", () => {
  // given
  const model = createTheBench("work", [PLACE_TRAY_WITH_A_LIMIT]);

  // when
  const defects = findChangingCollectionDefects(model);

  // then
  assert.deepEqual(defects.map(defect => defect.code), ["computation-holds-a-changing-collection"]);
});

const STOCK_FOLDER = "src/main/java/shop/stock";

const MOVED_STOCK_FOLDER = "src/main/java/shop/stock/ledger";

const createStockTree = () => {
  const repositoryRoot = createTemporaryFolder("changing-collections-");
  fs.mkdirSync(path.join(repositoryRoot, STOCK_FOLDER), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, STOCK_FOLDER, "StockLedger.java"), "public class StockLedger {\n    public void receiveProduct(String productId, int count) {\n        stockOfProductMap.put(productId, count);\n    }\n}\n");
  return readCurrentTree(repositoryRoot);
};

const createMovedStockLedger = methods => createDesignModel({
  version: 1,
  folders: [{ path: MOVED_STOCK_FOLDER, kind: "modified", innerAbstractions: [{ name: "StockLedger.java", kind: "moved", oldPath: `${STOCK_FOLDER}/StockLedger.java` }] }],
  classes: [{ file: `${MOVED_STOCK_FOLDER}/StockLedger.java`, kindWord: "class", name: "StockLedger", zone: "domain", does: "computes", exposed: true, fields: [{ name: "stockOfProductMap", type: "Map<String, Integer>" }], methods }],
  decisions: {},
});

test("should report a recheck case when the tree body of a moved computing class puts into its map and the model gives no body", () => {
  // given
  const model = createMovedStockLedger([]);

  // when
  const defects = findChangingCollectionDefects(model, createStockTree());

  // then
  assert.deepEqual(defects.map(defect => defect.sentence), ["StockLedger is a moved computing class of the domain zone whose field stockOfProductMap holds a changing collection: receiveProduct changes its content, so the same inputs can give other outputs; keep what a call has seen in a parameter or a local of that call (designing.md §3), or answer under scriptCases with why the collection is filled once and then only read"]);
  assert.deepEqual(findChangingCollectionDefects(model), []);
});

test("should report no case for a moved computing class when the model removes the method that puts into its map", () => {
  // given
  const model = createMovedStockLedger([]);
  model.classes[0].removed = ["receiveProduct"];

  // when
  const defects = findChangingCollectionDefects(model, createStockTree());

  // then
  assert.deepEqual(defects, []);
});
