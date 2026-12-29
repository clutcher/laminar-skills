import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { BesideUntruth, findUntruthsBesideTheFile } from "../scripts/beside-truths.mjs";
import { createTemporaryFolder } from "../../run-checklist/tests/review-scripts/temporary-folders.mjs";
import { writeRunWithItsFacts } from "./fixtures/runWithItsFacts.mjs";

const SCRIPT = fileURLToPath(new URL("../scripts/truth-check.mjs", import.meta.url));

const PLACE = { source: "src/Cart.java", fromLine: 3, toLine: 6 };

const SHAPE_MODEL = { classes: [{ file: "src/Cart.java", name: "Cart", methods: [{ name: "add", body: "return 1;" }, { name: "clear" }] }] };

const createRecord = changes => ({ id: "A1", scale: "method", name: "add", places: [PLACE], ...changes });

const createFile = record => ({ mode: "SHAPE", abstractions: [record], judgedOrder: [{ judgedId: record.id }] });

const listKinds = (file, beside) => findUntruthsBesideTheFile(file, beside).map(({ kind }) => kind);

const SHAPE_FAULTS = [
  ["a method with a body says it has none", createRecord({ body: { availability: "not given" } }), [BesideUntruth.BODY_UNLIKE_THE_SHAPE]],
  ["a method with no body says nothing", createRecord({ name: "clear" }), [BesideUntruth.BODY_UNLIKE_THE_SHAPE]],
  ["a type with a method body says it has none", createRecord({ scale: "class", name: "Cart", body: { availability: "not given" } }), [BesideUntruth.BODY_UNLIKE_THE_SHAPE]],
  ["a test method has a test kind", createRecord({ applicationRole: { testRole: "helper" } }), [BesideUntruth.TEST_ROLE_UNLIKE_THE_SHAPE]],
  ["a test method has a kind that is not known", createRecord({ applicationRole: { testRole: "not known" } }), []],
];

for (const [name, record, kinds] of SHAPE_FAULTS) {
  test(`should compare a record with the shape model when ${name}`, () => {
    assert.deepEqual(listKinds(createFile(record), { shapeModel: SHAPE_MODEL }), kinds);
  });
}

test("should compare a method with the type that encloses it when another type of the file has a method of the same name", () => {
  const order = { file: "src/Cart.java", name: "Order", methods: [{ name: "clear", body: "return 1;" }] };
  const [ofTheCart, ofTheOrder] = [["C1", "Cart"], ["C2", "Order"]].map(([id, name]) => ({ id, scale: "class", name, places: [PLACE], reviewScope: "context only" }));
  const file = createFile(createRecord({ name: "clear", enclosingAbstractionId: "C1" }));
  file.abstractions.push(ofTheCart, ofTheOrder);

  assert.deepEqual(listKinds(file, { shapeModel: { classes: [...SHAPE_MODEL.classes, order] } }), [BesideUntruth.BODY_UNLIKE_THE_SHAPE]);
});

const createExtracted = changes => ({ id: "A1", scale: "METHOD", name: "add", isTest: false, boundaryRank: "MODULE_BOUNDARY", facts: {}, measures: { stepCount: 2 }, lines: { from: 3, to: 6 }, ...changes });

const createGraph = extracted => ({ extractedReview: { abstractions: [{ ...createExtracted({ id: "A0", name: "src" }), innerAbstractions: [extracted] }] } });

const TRUE_MARKS = { applicationRole: { boundaryRank: "module boundary" }, body: { stepCount: 2 } };

const GRAPH_FAULTS = [
  ["says what the graph holds", TRUE_MARKS, {}, []],
  ["has lost its rank", { body: { stepCount: 2 } }, {}, [BesideUntruth.RANK_UNLIKE_THE_GRAPH]],
  ["has another count of steps", { ...TRUE_MARKS, body: { stepCount: 3 } }, {}, [BesideUntruth.STEP_COUNT_UNLIKE_THE_GRAPH]],
  ["has lost the mark of its test runner", TRUE_MARKS, { facts: { hasNoTestRunner: true } }, [BesideUntruth.TEST_RUNNER_UNLIKE_THE_GRAPH]],
  ["is a test where the graph holds a helper", { applicationRole: { boundaryRank: "module boundary", testRole: "test" }, body: { stepCount: 2 } }, { isTest: true, testKind: "HELPER" }, [BesideUntruth.TEST_ROLE_UNLIKE_THE_GRAPH]],
];

for (const [name, marks, extracted, kinds] of GRAPH_FAULTS) {
  test(`should compare a record with the code graph when it ${name}`, () => {
    const file = { ...createFile(createRecord(marks)), mode: "PATCH" };

    assert.deepEqual(listKinds(file, { codeGraph: createGraph(createExtracted(extracted)) }), kinds);
  });
}

test("should read the shape model and the code graph that stand beside the file", () => {
  const runFolder = createTemporaryFolder("beside-truths-");
  const file = { version: 5, mode: "SHAPE", sources: [{ path: "src/Cart.java" }], decisions: [], relations: [], abstractions: [{ id: "A1", scale: "class", name: "Cart", namePlace: PLACE, places: [PLACE] }], judgedOrder: [{ judgedId: "A1" }] };
  const abstractionsFile = writeRunWithItsFacts(runFolder, file);
  fs.writeFileSync(path.join(runFolder, "shape-model.json"), JSON.stringify({ classes: [{ file: "src/Cart.java", name: "Cart", methods: [] }] }));

  const check = spawnSync("node", [SCRIPT, "--before-enclosing-ids", abstractionsFile], { encoding: "utf8" });

  assert.match(check.stdout, new RegExp(BesideUntruth.BODY_UNLIKE_THE_SHAPE));
  assert.match(check.stdout, /1 source\(s\) with no line count, so their lines are not checked/);
  assert.equal(check.status, 1);
});
