import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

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
  folders: [{ path: WEB, kind: "modified", children: [{ name: "OrderController.kt", kind: "modified" }, { name: "OrderResponse.kt", kind: "unchanged" }] }],
  classes: [
    { file: `${WEB}/OrderController.kt`, kindWord: "class", name: "OrderController", fields: [], methods: [{ name: "placeOrder", parameters: [{ name: "cartId", type: "String" }], returns: "OrderResponse" }] },
    { file: `${CARTS}/Cart.kt`, kindWord: "class", name: "Cart", fields: [{ name: "lines", type: "List<CartLine>" }], methods: [] },
  ],
};

function prepareTheShapeRun() {
  const repository = createTemporaryFolder("shape-listed-");
  for (const [filePath, text] of Object.entries(BASE_FILES)) {
    fs.mkdirSync(path.join(repository, path.dirname(filePath)), { recursive: true });
    fs.writeFileSync(path.join(repository, filePath), text);
  }
  const shapeModelPath = path.join(createTemporaryFolder("shape-model-"), "controller.json");
  fs.writeFileSync(shapeModelPath, JSON.stringify(THE_CONTROLLER_SHAPE));
  const runFolder = path.join(createTemporaryFolder("shape-run-"), "run");
  execFileSync("node", [path.join(scripts, "runReview.mjs"), "prepare", "--run", runFolder, "--repo", repository, "--shape", shapeModelPath, "--judges", "simplicity-module"], { encoding: "utf8" });
  return JSON.parse(fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8")).codeUnderReview.map(codeUnderReview => codeUnderReview.displayName);
}

test("should judge a folder the shape model lists at its own scale where only the internals of its files change", () => {
  assert.ok(prepareTheShapeRun().includes(WEB));
});

test("should judge a folder the shape model does not list below its scale where only the internals of its files change", () => {
  assert.equal(prepareTheShapeRun().includes(CARTS), false);
});
