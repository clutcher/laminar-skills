import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));
const { writeDesignText } = await import(path.join(scripts, "render/DesignText.mjs"));
const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));

const STOCK = "src/main/java/org/example/nursery/stock";

const SEPARATE_TYPE_CODE = "public record SeedlingBatches(List<SeedlingBatch> batches) {\n}";

const createTheOptions = (secondShape, secondCode) => [
  { name: "a list", shape: "BatchShelf#listReadyBatches returns List<SeedlingBatch>" },
  { name: "a separate type", shape: secondShape, ...(secondCode ? { code: secondCode } : {}) },
];

const createTheModel = (options = createTheOptions("adds a new record SeedlingBatches that holds the list")) => createDesignModel({
  version: 1,
  folders: [{ path: STOCK, kind: "modified", innerAbstractions: [{ name: "BatchShelf.java", kind: "modified" }, { name: "BatchPricing.java", kind: "created" }, { name: "BatchPricingByAge.java", kind: "created" }] }],
  classes: [
    { file: `${STOCK}/BatchShelf.java`, kindWord: "class", name: "BatchShelf", exposed: true, fields: [], methods: [] },
    { file: `${STOCK}/BatchPricing.java`, kindWord: "interface", name: "BatchPricing", exposed: true, fields: [], methods: [] },
    { file: `${STOCK}/BatchPricingByAge.java`, kindWord: "class", name: "BatchPricingByAge", exposed: true, implements: ["BatchPricing"], fields: [], methods: [] },
  ],
  decisions: { questions: [{ id: "ready-batches", fact: "Whether the ready batches travel as a list or as a type of their own.", options, recommendation: "a list, because no rule of its own holds the batches", autonomous: "default" }] },
});

const listOptionDefects = model => checkDesignModel(model).defects.filter(defect => defect.code === "option-without-code").map(defect => defect.path);

test("should report an option without code when the option adds a class and shows no code", () => {
  // when
  const paths = listOptionDefects(createTheModel());

  // then
  assert.deepEqual(paths, ["decisions.questions[0].options[1].code"]);
});

test("should report no option without code when the option that adds a class shows its code", () => {
  // when
  const paths = listOptionDefects(createTheModel(createTheOptions("adds a new record SeedlingBatches that holds the list", SEPARATE_TYPE_CODE)));

  // then
  assert.deepEqual(paths, []);
});

test("should report an option without code when the option removes a class of the model", () => {
  // when
  const paths = listOptionDefects(createTheModel(createTheOptions("BatchPricingByAge is removed, and BatchShelf prices each batch")));

  // then
  assert.deepEqual(paths, ["decisions.questions[0].options[1].code"]);
});

test("should print the code of an option under its line in the questions of design.md", () => {
  // when
  const text = writeDesignText(createTheModel(createTheOptions("adds a new record SeedlingBatches that holds the list", SEPARATE_TYPE_CODE)));

  // then
  assert.ok(text.includes("- a separate type: adds a new record SeedlingBatches that holds the list\n\n  ```\n  public record SeedlingBatches(List<SeedlingBatch> batches) {\n  }\n  ```\n"), text);
});

test("should print the count of the unlisted files of a modified folder and the implementations of an interface when the render reads the current tree", () => {
  // given
  const repositoryRoot = createTemporaryFolder("design-end-tree-");
  for (const file of ["BatchShelf.java", "SeedlingBatch.java", "release/BatchRelease.java"]) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, STOCK, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, STOCK, file), "package org.example.nursery.stock;\n");
  }

  // when
  const withTree = writeDesignText(createTheModel(), null, new Set(), [], readCurrentTree(repositoryRoot));
  const withoutTree = writeDesignText(createTheModel());

  // then
  assert.ok(withTree.includes("  1 more file [unchanged, not in the model]"), withTree);
  assert.ok(!withTree.includes("SeedlingBatch.java") && !withTree.includes("BatchRelease.java"), withTree);
  assert.ok(withTree.includes("implemented by BatchPricingByAge"), withTree);
  assert.ok(!withoutTree.includes("not in the model") && !withoutTree.includes("implemented by"), withoutTree);
});
