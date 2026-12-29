import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findRenamesWithoutFindingDefects } = await import(path.join(scripts, "check/RenamesWithoutFinding.mjs"));
const { findTriedNameDefects } = await import(path.join(scripts, "check/TriedNames.mjs"));

const STOCK = "src/main/java/org/example/nursery/stock";

const createAMethod = (name, body) => ({ visibility: body ? "public" : "private", name, parameters: [{ name: "batch", type: "SeedlingBatch" }], returns: "boolean", ...(body ? { body } : {}) });

// The class of the plan: a public method with a body and a named private part with no body.
const createTheModel = ({ className = "BatchRelease", publicName = "releaseBatch", partName = "isRootedEnough", file = `${STOCK}/BatchRelease.java`, oldName, fields = [] } = {}) => createDesignModel({
  version: 1,
  folders: [{ path: path.dirname(file), kind: "created", innerAbstractions: [{ name: path.basename(file), kind: "created" }] }],
  classes: [{ file, kindWord: "class", name: className, exposed: true, fields, ...(oldName ? { oldName } : {}), methods: [createAMethod(publicName, `return ${partName}(batch);`), createAMethod(partName)] }],
  decisions: {},
});

const createReview = (scale, name, enclosing) => `## Simplicity\n\n1. ${scale} \`${name}\`${enclosing ? ` in \`${enclosing}\`` : ""}\n   - Unnamed Part Failure: a detail sits among the parts.\n`;

const createShapeRun = (run, shapeModel, text = "") => ({ run, text, shapeModel, classes: shapeModel ? shapeModel.classes : [] });

const listTexts = defects => defects.map(defect => `${defect.code} ${defect.sentence}`);

test("should report a recheck case when a fix renames a private part that no item names", () => {
  // given
  const shapeRuns = [createShapeRun(1, createTheModel(), createReview("Method", "releaseBatch", "BatchRelease")), createShapeRun(2, createTheModel({ partName: "hasRootedLongEnough" }))];

  // when
  const defects = findRenamesWithoutFindingDefects(createTheModel({ partName: "hasRootedLongEnough" }), { shapeRuns });

  // then
  assert.deepEqual(listTexts(defects), ["renamed-without-finding BatchRelease#isRootedEnough became BatchRelease#hasRootedLongEnough in shape run 2, and no item of the run folder, of a shape run or of the decided list names BatchRelease#isRootedEnough; say in 1 line why BatchRelease#hasRootedLongEnough is the better name, and name each class, method or field that holds it"]);
});

test("should report no case when the fix renames the method that the item names", () => {
  // given
  const shapeRuns = [createShapeRun(1, createTheModel(), createReview("Method", "releaseBatch", "BatchRelease")), createShapeRun(2, createTheModel({ publicName: "releaseRootedBatch" }))];

  // when
  const defects = findRenamesWithoutFindingDefects(createTheModel({ publicName: "releaseRootedBatch" }), { shapeRuns });

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the decided list names the renamed method", () => {
  // given
  const shapeRuns = [createShapeRun(1, createTheModel()), createShapeRun(2, createTheModel({ partName: "hasRootedLongEnough" }))];
  const decidedList = [{ displayName: "BatchRelease#isRootedEnough", check: "S2", reason: "fix apart", says: "the user asked for the rename" }];

  // when
  const defects = findRenamesWithoutFindingDefects(createTheModel({ partName: "hasRootedLongEnough" }), { shapeRuns, decidedList });

  // then
  assert.deepEqual(defects, []);
});

test("should report no case for an oldName when no run folder is given, and 1 when one is", () => {
  // given
  const model = createTheModel({ className: "BatchRelease", oldName: "BatchHandler" });

  // when
  const withoutRunFolder = findRenamesWithoutFindingDefects(model, {});
  const withRunFolder = findRenamesWithoutFindingDefects(model, { reviewText: createReview("Method", "releaseBatch", "BatchHandler") });

  // then
  assert.deepEqual(withoutRunFolder, []);
  assert.deepEqual(listTexts(withRunFolder), ["renamed-without-finding BatchHandler became BatchRelease in the model, and no item of the run folder, of a shape run or of the decided list names BatchHandler; say in 1 line why BatchRelease is the better name, and name each class, method or field that holds it"]);
});

const createTheClockField = (name, oldName) => ({ visibility: "private", name, type: "Clock", ...(oldName ? { oldName } : {}) });

test("should report a recheck case when a fix renames a field that no item names and no oldName records", () => {
  // given
  const shapeRuns = [createShapeRun(1, createTheModel({ fields: [createTheClockField("clock")] }), createReview("Method", "releaseBatch", "BatchRelease")), createShapeRun(2, createTheModel({ fields: [createTheClockField("nurseryClock")] }))];

  // when
  const defects = findRenamesWithoutFindingDefects(createTheModel({ fields: [createTheClockField("nurseryClock")] }), { shapeRuns });

  // then
  assert.deepEqual(listTexts(defects), ["renamed-without-finding BatchRelease#clock became BatchRelease#nurseryClock in shape run 2, and no item of the run folder, of a shape run or of the decided list names BatchRelease#clock; say in 1 line why BatchRelease#nurseryClock is the better name, and name each class, method or field that holds it"]);
});

test("should report no case when the fix renames the field that the item names", () => {
  // given
  const shapeRuns = [createShapeRun(1, createTheModel({ fields: [createTheClockField("clock")] }), createReview("Variable", "clock", "BatchRelease")), createShapeRun(2, createTheModel({ fields: [createTheClockField("nurseryClock")] }))];

  // when
  const defects = findRenamesWithoutFindingDefects(createTheModel({ fields: [createTheClockField("nurseryClock")] }), { shapeRuns });

  // then
  assert.deepEqual(defects, []);
});

test("should pair no field when 2 gone fields have the type of the added field", () => {
  // given
  const shapeRuns = [createShapeRun(1, createTheModel({ fields: [createTheClockField("clock"), createTheClockField("auditClock")] })), createShapeRun(2, createTheModel({ fields: [createTheClockField("nurseryClock")] }))];

  // when
  const defects = findRenamesWithoutFindingDefects(createTheModel({ fields: [createTheClockField("nurseryClock")] }), { shapeRuns });

  // then
  assert.deepEqual(defects, []);
});

test("should report the class and none of its methods when a class rename keeps the method names", () => {
  // given
  const shapeRuns = [createShapeRun(1, createTheModel()), createShapeRun(2, createTheModel({ className: "SeedlingRelease" }))];

  // when
  const defects = findRenamesWithoutFindingDefects(createTheModel({ className: "SeedlingRelease" }), { shapeRuns });

  // then
  assert.deepEqual(defects.map(defect => defect.sentence.split(" in ")[0]), ["BatchRelease became SeedlingRelease"]);
});

test("should pair only the classes of a run folder that holds no saved shape model", () => {
  // given
  const shapeRuns = [
    { run: 1, text: "", classes: [{ name: "BatchRelease", file: `${STOCK}/BatchRelease.java`, methods: [{ name: "releaseBatch" }] }] },
    { run: 2, text: "", classes: [{ name: "BatchRelease", file: `${STOCK}/BatchRelease.java`, methods: [{ name: "releaseBatch" }] }] },
  ];

  // when
  const defects = findRenamesWithoutFindingDefects(createTheModel({ partName: "hasRootedLongEnough" }), { shapeRuns });

  // then
  assert.deepEqual(defects, []);
});

test("should pair a moved and renamed class by its methods with no body when the run folders hold the saved shape models", () => {
  // given
  const createTheStore = (name, file) => createDesignModel({
    version: 1,
    folders: [{ path: path.dirname(file), kind: "created", innerAbstractions: [{ name: path.basename(file), kind: "created" }] }],
    classes: [{ file, kindWord: "interface", name, exposed: true, fields: [], methods: [createAMethod("findBatch"), createAMethod("saveBatch")] }],
    decisions: {},
  });
  const movedStore = createTheStore("SeedlingStore", `${STOCK}/app/spi/SeedlingStore.java`);
  const shapeRuns = [
    createShapeRun(1, createTheStore("BatchStore", `${STOCK}/BatchStore.java`), "1. Class `BatchStore`\n   - Prediction Failure: the name predicts the store of a batch.\n"),
    createShapeRun(2, movedStore, "1. Class `SeedlingStore`\n   - Prediction Failure: the name predicts the store of a seedling.\n"),
  ];

  // when
  const defects = findTriedNameDefects(movedStore, shapeRuns);

  // then
  assert.deepEqual(defects.map(defect => defect.code), ["renamed-class-raised-again"]);
});
