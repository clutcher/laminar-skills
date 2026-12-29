import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findConstantInstanceDefects } = await import(path.join(scripts, "check/ConstantInstances.mjs"));

const GREENHOUSE = "src/main/java/org/example/greenhouse/climate";

const CLIMATE_RULE = { file: `${GREENHOUSE}/ClimateRule.java`, kindWord: "record", name: "ClimateRule", zone: "domain", exposed: true,
  fields: [{ name: "minimumHumidity", type: "int" }, { name: "maximumTemperature", type: "int" }], methods: [] };

const TROPICAL_HOUSE = { file: `${GREENHOUSE}/TropicalHouse.java`, kindWord: "class", name: "TropicalHouse", zone: "domain", does: "computes", exposed: true,
  fields: [{ name: "CLIMATE", type: "ClimateRule" }], methods: [] };

const createTheClimateModel = classes => createDesignModel({
  version: 1,
  folders: [{ path: GREENHOUSE, kind: "modified", innerAbstractions: classes.map(theClass => ({ name: path.basename(theClass.file), kind: "modified" })) }],
  classes,
  decisions: {},
});

test("should report a recheck case when a modified record has no instance but a constant of another class", () => {
  // given
  const model = createTheClimateModel([CLIMATE_RULE, TROPICAL_HOUSE]);

  // when
  const defects = findConstantInstanceDefects(model);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.sentence}`), [
    "record-only-in-constants true ClimateRule is a modified record whose only instances are constants of other classes, TropicalHouse.CLIMATE, and no body of the model creates it",
  ]);
});

test("should report no case when a body of the model creates the record", () => {
  // given
  const readClimateRule = { visibility: "public", name: "readClimateRule", parameters: [{ name: "settings", type: "HouseSettings" }], returns: "ClimateRule",
    body: "return new ClimateRule(settings.humidity(), settings.temperature());" };
  const model = createTheClimateModel([CLIMATE_RULE, { ...TROPICAL_HOUSE, methods: [readClimateRule] }]);

  // when
  const defects = findConstantInstanceDefects(model);

  // then
  assert.deepEqual(defects, []);
});
