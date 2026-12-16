import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));
const { findParameterCountDefects } = await import(path.join(scripts, "check/ParameterCounts.mjs"));

const PARCELS = "src/main/java/parcels";

const PARCEL_FILE = `${PARCELS}/ParcelShelf.java`;

const createParameters = count => Array.from({ length: count }, (unused, at) => ({ name: `value${at}`, type: "String" }));

const createTheMethod = (name, parameterCount, more = {}) => ({ visibility: "private", name, parameters: createParameters(parameterCount), returns: "void", ...more });

const createTheModel = (methods, more = {}, kind = "created") => createDesignModel({
  version: 1,
  folders: [{ path: PARCELS, kind: "modified", children: [{ name: "ParcelShelf.java", kind }] }],
  classes: [{ file: PARCEL_FILE, kindWord: "class", name: "ParcelShelf", methods, ...more }],
  decisions: {},
});

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`);

test("should report a recheck case when a method of a created class takes 5 parameters", () => {
  // given
  const model = createTheModel([createTheMethod("placeParcel", 5)]);

  // when
  const defects = findParameterCountDefects(model, null);

  // then
  assert.deepEqual(listCodes(defects), ["method-takes-more-than-4-parameters true classes[0].methods[0].parameters"]);
  assert.match(defects[0].sentence, /^ParcelShelf#placeParcel takes 5 parameters, and the limit is 4 or fewer, by code-style methods\.md §12;/);
});

test("should not report a method with 4 parameters, a constructor or a method of the config zone", () => {
  // given
  const model = createTheModel([createTheMethod("placeParcel", 4), createTheMethod("ParcelShelf", 6)]);
  const configModel = createTheModel([createTheMethod("placeParcel", 6)], { zone: "config" });

  // when
  const defects = [...findParameterCountDefects(model, null), ...findParameterCountDefects(configModel, null)];

  // then
  assert.deepEqual(defects, []);
});

test("should not report a method that is marked unchanged or that a project override clears", () => {
  // given
  const unchangedModel = createTheModel([createTheMethod("placeParcel", 5, { unchanged: true })], {}, "modified");
  const overriddenModel = createTheModel([createTheMethod("placeParcel", 5)]);
  overriddenModel.decisions.conventions = { overrides: [{ kind: "override", codeStyle: "code-style methods.md §12" }] };

  // when
  const defects = [...findParameterCountDefects(unchangedModel, null), ...findParameterCountDefects(overriddenModel, null)];

  // then
  assert.deepEqual(defects, []);
});

const checkTheAnswer = reason => {
  const model = createTheModel([createTheMethod("placeParcel", 5)]);
  const [defect] = findParameterCountDefects(model, null);
  model.decisions.scriptCases = [{ code: defect.code, name: "ParcelShelf#placeParcel", text: defect.sentence, reason }];
  return checkDesignModel(model).defects.filter(checked => checked.code === defect.code).map(checked => [checked.matched, checked.foundWrong]);
};

test("should keep the case open when the answer under scriptCases names no parameter of the method", () => {
  // given
  const reason = "Each value is needed to place the parcel.";

  // when
  const marks = checkTheAnswer(reason);

  // then
  assert.deepEqual(marks, [[false, false]]);
});

test("should close the case when the answer under scriptCases names every parameter and says why they are unrelated", () => {
  // given
  const reason = "value0/value1/value2, value3 and value4 come from 5 separate sources, and no grouping can name them.";

  // when
  const marks = checkTheAnswer(reason);

  // then
  assert.deepEqual(marks, [[true, true]]);
});
