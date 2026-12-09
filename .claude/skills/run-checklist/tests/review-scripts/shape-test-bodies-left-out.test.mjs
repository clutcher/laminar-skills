import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { listWhatTheShapeShows, readShapeModel } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { ShapeAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/shape/ShapeAbstractions.mjs"));
const { ReviewFilter } = await import(path.join(scripts, "review/prepare/selection/ReviewFilter.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { buildScope, formatScopeLine, formatTestBodiesLeftOut } = await import(path.join(scripts, "review/render/sections/ScopeLine.mjs"));

const HIVES = "src/main/kotlin/org/apiary/hives";
const HIVE_TESTS = "src/test/kotlin/org/apiary/hives";

const INSPECT_BODY = "fun inspect(hive: Hive): Inspection {\n    return Inspection(hive, clock.today())\n}";

const TEST_BODY = "fun shouldInspectTheHiveOfToday() {\n    assertEquals(today, inspector.inspect(hive).day)\n}";

const productionClasses = [
  { file: `${HIVES}/HiveInspector.kt`, kindWord: "class", name: "HiveInspector", methods: [{ name: "inspect", parameters: [{ name: "hive", type: "Hive" }], returns: "Inspection", body: INSPECT_BODY }] },
];

const testClass = { file: `${HIVE_TESTS}/HiveInspectorTest.kt`, kindWord: "class", name: "HiveInspectorTest", methods: [{ name: "shouldInspectTheHiveOfToday", parameters: [], body: TEST_BODY }] };

const prepareTheHiveRun = classes => {
  const repository = createTemporaryFolder("shape-apiary-");
  fs.writeFileSync(path.join(repository, "README.md"), "apiary\n");
  const shapeModel = readShapeModel({ version: 1, classes });
  const reviewAbstractions = new ShapeAbstractions(shapeModel, repository, "hives.json").buildReviewAbstractions();
  return new PrepareStep(reviewAbstractions, { filter: ReviewFilter.createForAShapeRun({}, listWhatTheShapeShows(shapeModel)), ioCachedRules: null }).run().buildPreparedFields();
};

test("should name each test body that a shape run leaves out, with their count", () => {
  const prepared = prepareTheHiveRun([...productionClasses, testClass]);

  assert.deepEqual(prepared.testBodiesLeftOut, { count: 1, methods: ["HiveInspectorTest#shouldInspectTheHiveOfToday"] });
});

test("should name no test body left out in a shape run with no test method", () => {
  const prepared = prepareTheHiveRun(productionClasses);

  assert.equal("testBodiesLeftOut" in prepared, false);
});

test("should print the test bodies left out on the prepare line and on the scope line", () => {
  const testBodiesLeftOut = { count: 1, methods: ["HiveInspectorTest#shouldInspectTheHiveOfToday"] };
  const scope = buildScope({ mode: "SHAPE", filter: { judges: ["judge-simplicity-class"], paths: [], scales: [] }, testBodiesLeftOut }, null, null);

  assert.equal(formatTestBodiesLeftOut(testBodiesLeftOut), "a shape run has no test method judge, so the bodies of 1 test method are not judged: HiveInspectorTest#shouldInspectTheHiveOfToday");
  assert.equal(formatScopeLine(scope), "**Scope** · filtered when the review was started · judges: simplicity-class · test bodies left out: 1 (HiveInspectorTest#shouldInspectTheHiveOfToday)");
});
