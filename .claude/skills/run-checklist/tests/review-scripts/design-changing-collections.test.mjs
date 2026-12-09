import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findChangingCollectionDefects } = await import(path.join(scripts, "check/ChangingCollections.mjs"));

const GREENHOUSE = "src/main/java/org/example/greenhouse/watering";

const LAST_WATERING_OF_BED_FIELD = { name: "lastWateringOfBedMap", type: "Map<String, Instant>" };

const createTheWateringPlanner = (kind, methods) => createDesignModel({
  version: 1,
  folders: [{ path: GREENHOUSE, kind: "modified", children: [{ name: "WateringPlanner.java", kind }] }],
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
  assert.deepEqual(defects.map(defect => defect.sentence), ["WateringPlanner is a modified computing class of the domain zone whose field lastWateringOfBedMap holds a changing collection: recordWatering changes its content"]);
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
  folders: [{ path: GREENHOUSE, kind: "modified", children: [{ name: "PottingBench.java", kind: "created" }] }],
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
