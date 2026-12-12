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

const HIVES = "src/main/kotlin/org/apiary/hives";

const HIVE_INSPECTOR_FILE = `${HIVES}/HiveInspector.kt`;

const createMethod = (name, local) => ({
  name,
  parameters: [{ name: "hive", type: "Hive" }],
  returns: "Inspection",
  body: `fun ${name}(hive: Hive): Inspection {\n    val ${local} = clock.today()\n    return Inspection(hive, ${local})\n}`,
});

const classes = [{ file: HIVE_INSPECTOR_FILE, kindWord: "class", name: "HiveInspector", methods: [createMethod("inspect", "today"), createMethod("close", "closed")] }];

const listJudgedNames = paths => {
  const repository = createTemporaryFolder("shape-apiary-");
  fs.writeFileSync(path.join(repository, "README.md"), "apiary\n");
  const shapeModel = readShapeModel({ version: 1, classes });
  const reviewAbstractions = new ShapeAbstractions(shapeModel, repository, "hives.json").buildReviewAbstractions();
  const filter = ReviewFilter.createForAShapeRun({ paths }, listWhatTheShapeShows(shapeModel));
  const prepared = new PrepareStep(reviewAbstractions, { filter, ioCachedRules: null }).run();
  return [...new Set(prepared.codeUnderReview.map(unit => unit.displayName || unit.name))];
};

test("should judge every method of a file when the path names no method", () => {
  assert.deepEqual(listJudgedNames([HIVE_INSPECTOR_FILE]), ["HiveInspector", "HiveInspector#inspect", "today in HiveInspector#inspect", "HiveInspector#close", "closed in HiveInspector#close"]);
});

test("should judge only the named method and its locals, and the class, when the path names a method", () => {
  assert.deepEqual(listJudgedNames([`${HIVE_INSPECTOR_FILE}#close`]), ["HiveInspector", "HiveInspector#close", "closed in HiveInspector#close"]);
});

test("should keep the methods of a path when the filter copies its scales", () => {
  const filter = new ReviewFilter({ paths: [`${HIVE_INSPECTOR_FILE}#close`, "src/other"] });

  assert.deepEqual(filter.copyWithScales(["method"]).convertToPathArguments().sort(), [`${HIVE_INSPECTOR_FILE}#close`, "src/other"].sort());
});
