import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { planTheReviewOfAShape } from "./review-of-a-change-fixture.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ReviewFilter } = await import(path.join(scripts, "review/prepare/ReviewFilter.mjs"));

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
  const review = planTheReviewOfAShape({ version: 1, classes }, { repository, paths });
  return [...new Set(review.judgeCalls.map(judgeCall => judgeCall.shownName))];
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
