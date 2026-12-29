import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { planTheReviewOfAShape } from "./review-of-a-change-fixture.mjs";

const WEB = "src/main/kotlin/org/shop/orders/web";
const CARTS = "src/main/kotlin/org/shop/carts";

const BASE_FILES = {
  [`${WEB}/OrderController.kt`]: "package org.shop.orders.web\n\nclass OrderController\n",
  [`${WEB}/OrderResponse.kt`]: "package org.shop.orders.web\n\ndata class OrderResponse(val orderId: String)\n",
  [`${CARTS}/Cart.kt`]: "package org.shop.carts\n\nclass Cart\n",
  [`${CARTS}/CartLine.kt`]: "package org.shop.carts\n\nclass CartLine\n",
};

const THE_CONTROLLER_SHAPE = {
  version: 1,
  folders: [{ path: WEB, kind: "modified", innerAbstractions: [{ name: "OrderController.kt", kind: "modified" }, { name: "OrderResponse.kt", kind: "unchanged" }] }],
  classes: [
    { file: `${WEB}/OrderController.kt`, kindWord: "class", name: "OrderController", fields: [], methods: [{ name: "placeOrder", parameters: [{ name: "cartId", type: "String" }], returns: "OrderResponse" }] },
    { file: `${CARTS}/Cart.kt`, kindWord: "class", name: "Cart", fields: [{ name: "lines", type: "List<CartLine>" }], methods: [] },
  ],
};

function listNamesJudgedInTheShapeRun() {
  const repository = createTemporaryFolder("shape-listed-");
  for (const [filePath, text] of Object.entries(BASE_FILES)) {
    fs.mkdirSync(path.join(repository, path.dirname(filePath)), { recursive: true });
    fs.writeFileSync(path.join(repository, filePath), text);
  }
  return planTheReviewOfAShape(THE_CONTROLLER_SHAPE, { repository, judges: ["simplicity-module"] }).judgeCalls.map(judgeCall => judgeCall.shownName);
}

test("should judge a folder the shape model lists at its own scale where only the internals of its files change", () => {
  assert.ok(listNamesJudgedInTheShapeRun().includes(WEB));
});

test("should judge a folder the shape model does not list below its scale where only the internals of its files change", () => {
  assert.equal(listNamesJudgedInTheShapeRun().includes(CARTS), false);
});
