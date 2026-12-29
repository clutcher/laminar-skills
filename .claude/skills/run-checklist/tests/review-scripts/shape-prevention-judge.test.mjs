import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { planTheReviewOfAShape } from "./review-of-a-change-fixture.mjs";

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
  folders: [{ path: ORDERING, kind: "created", innerAbstractions: [{ name: "Order.kt", kind: "created" }] }],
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

const reviewTheOrderingShape = () => planTheReviewOfAShape(THE_ORDERING_SHAPE, { repository: writeTheShopRepository() });

const listNamesJudgedBy = (review, judgeType) => review.listJudgeCalls(judgeType).map(judgeCall => `${judgeCall.judged.scaleWord} ${judgeCall.shownName}`).sort();

const readTheScreenedSectionsOf = (review, shownName) => review.listTextsOfTheScreenBatches()
  .flatMap(text => JSON.parse(text).abstractions)
  .find(abstraction => abstraction.displayName === shownName).slice.map(section => section.section);

test("should give the prevention judge each class and each method with a body of a shape, and no folder", () => {
  const review = reviewTheOrderingShape();

  assert.deepEqual(listNamesJudgedBy(review, PREVENTION_JUDGE), ["CLASS Order", "METHOD Order#pay", "METHOD Order#requirePayable"]);
});

test("should show the prevention judge of a shape method the body of each method of its class that it calls", () => {
  const review = reviewTheOrderingShape();

  const itemText = review.findJudgeCall(PREVENTION_JUDGE, "Order#pay").text;

  assert.ok(itemText.includes(SHAPE_CALLED_BODIES_HEADING));
  assert.ok(itemText.includes(`${ORDER_FILE}:11: if (status != "PLACED") throw IllegalStateException(status)`));
});

test("should keep the called bodies of a shape method out of the method judge where no other place holds its decision", () => {
  const review = reviewTheOrderingShape();

  assert.equal(review.findJudgeCall(METHOD_JUDGE, "Order#pay").text.includes(SHAPE_CALLED_BODIES_HEADING), false);
});

test("should keep the called bodies of a shape method out of the screen", () => {
  const review = reviewTheOrderingShape();

  assert.equal(readTheScreenedSectionsOf(review, "Order#pay").includes("shapeCalledBodies"), false);
});
