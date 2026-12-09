import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const SHOP = "src/main/kotlin/org/shop";
const ORDERING = `${SHOP}/ordering`;
const ORDER_FILE = `${ORDERING}/Order.kt`;

const PREVENTION_JUDGE = "judge-correctness-prevention";
const METHOD_JUDGE = "judge-simplicity-method";
const SHAPE_CALLED_BODIES_HEADING = "--- shapeCalledBodies";

const PAY_BODY = "fun pay(paidAt: Instant) {\n    requirePayable()\n    this.paidAt = paidAt\n}";
const REQUIRE_PAYABLE_BODY = "private fun requirePayable() {\n    if (status != \"PLACED\") throw IllegalStateException(status)\n}";

const THE_ORDERING_SHAPE = {
  version: 1,
  folders: [{ path: ORDERING, kind: "created", children: [{ name: "Order.kt", kind: "created" }] }],
  classes: [{
    file: ORDER_FILE,
    kindWord: "class",
    name: "Order",
    fields: [{ name: "status", type: "String" }, { name: "paidAt", type: "Instant?" }],
    methods: [
      { name: "pay", parameters: [{ name: "paidAt", type: "Instant" }], returns: "Unit", body: PAY_BODY },
      { name: "requirePayable", visibility: "private", parameters: [], returns: "Unit", body: REQUIRE_PAYABLE_BODY },
    ],
  }],
};

const writeTheShopRepository = () => {
  const repository = createTemporaryFolder("shape-shop-");
  fs.mkdirSync(path.join(repository, SHOP), { recursive: true });
  fs.writeFileSync(path.join(repository, SHOP, "ShopApplication.kt"), "package org.shop\n\nclass ShopApplication\n");
  return repository;
};

const prepareTheOrderingRun = () => {
  const repository = writeTheShopRepository();
  const shapeModelPath = path.join(createTemporaryFolder("shape-model-"), "ordering.json");
  fs.writeFileSync(shapeModelPath, JSON.stringify(THE_ORDERING_SHAPE));
  const runFolder = path.join(createTemporaryFolder("shape-run-"), "run");
  execFileSync("node", [path.join(scripts, "runReview.mjs"), "prepare", "--run", runFolder, "--repo", repository, "--shape", shapeModelPath], { encoding: "utf8" });
  return { runFolder, prepared: JSON.parse(fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8")) };
};

const listDisplayNamesJudgedBy = (prepared, judgeType) => prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.judgeType === judgeType).map(codeUnderReview => `${codeUnderReview.scale} ${codeUnderReview.displayName}`).sort();

const readTheItemText = (runFolder, prepared, displayName, judgeType) => {
  const codeUnderReview = prepared.codeUnderReview.find(candidate => candidate.displayName === displayName && candidate.judgeType === judgeType);
  return fs.readFileSync(path.join(runFolder, "code-under-review", `${codeUnderReview.id}-${judgeType}.md`), "utf8");
};

const readTheScreenedSectionsOf = (runFolder, displayName) => {
  const screenFolder = path.join(runFolder, "screen-batches");
  const screened = fs.readdirSync(screenFolder).flatMap(file => JSON.parse(fs.readFileSync(path.join(screenFolder, file), "utf8")).abstractions);
  return screened.find(abstraction => abstraction.displayName === displayName).slice.map(section => section.section);
};

test("should give the prevention judge each class and each method with a body of a shape, and no folder", () => {
  const { prepared } = prepareTheOrderingRun();

  assert.deepEqual(listDisplayNamesJudgedBy(prepared, PREVENTION_JUDGE), ["CLASS Order", "METHOD Order#pay", "METHOD Order#requirePayable"]);
});

test("should show the prevention judge of a shape method the body of each method of its class that it calls", () => {
  const { runFolder, prepared } = prepareTheOrderingRun();

  const itemText = readTheItemText(runFolder, prepared, "Order#pay", PREVENTION_JUDGE);

  assert.ok(itemText.includes(SHAPE_CALLED_BODIES_HEADING));
  assert.ok(itemText.includes(`${ORDER_FILE}:11: if (status != "PLACED") throw IllegalStateException(status)`));
});

test("should keep the called bodies of a shape method out of the method judge where no other place holds its decision", () => {
  const { runFolder, prepared } = prepareTheOrderingRun();

  assert.equal(readTheItemText(runFolder, prepared, "Order#pay", METHOD_JUDGE).includes(SHAPE_CALLED_BODIES_HEADING), false);
});

test("should keep the called bodies of a shape method out of the screen", () => {
  const { runFolder } = prepareTheOrderingRun();

  assert.equal(readTheScreenedSectionsOf(runFolder, "Order#pay").includes("shapeCalledBodies"), false);
});
