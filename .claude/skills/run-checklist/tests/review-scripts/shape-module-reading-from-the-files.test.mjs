import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readShapeModel } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { ShapeAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/shape/ShapeAbstractions.mjs"));

const SHOP = "src/main/java/org/shop";
const ORDERS = `${SHOP}/orders`;
const MODEL = `${ORDERS}/app/domain/model`;

const BASE_FILES = {
  "build.gradle": "plugins {\n    id 'java'\n}\n\ndependencies {\n    implementation 'org.springframework.boot:spring-boot-starter-web'\n}\n",
  [`${SHOP}/ShopApplication.java`]: "package org.shop;\n\nimport org.springframework.boot.autoconfigure.SpringBootApplication;\n\n@SpringBootApplication\npublic class ShopApplication {\n}\n",
  [`${ORDERS}/app/api/ApiForOrderPlacement.java`]: "package org.shop.orders.app.api;\n\npublic interface ApiForOrderPlacement {\n}\n",
  [`${ORDERS}/app/spi/OrderRepository.java`]: "package org.shop.orders.app.spi;\n\npublic interface OrderRepository {\n}\n",
  [`${ORDERS}/in/web/OrderController.java`]: "package org.shop.orders.in.web;\n\npublic class OrderController {\n}\n",
  [`${ORDERS}/out/memory/OrderRepositoryUsingMemory.java`]: "package org.shop.orders.out.memory;\n\npublic class OrderRepositoryUsingMemory {\n}\n",
  [`${MODEL}/Cart.java`]: "package org.shop.orders.app.domain.model;\n\npublic record Cart(String cartId) {\n}\n",
};

const THE_ORDER_SHAPE = {
  version: 1,
  folders: [{ path: MODEL, kind: "modified", innerAbstractions: [{ name: "Cart.java", kind: "unchanged" }, { name: "Order.java", kind: "created" }, { name: "OrderNotFoundException.java", kind: "created" }] }],
  classes: [
    { file: `${MODEL}/Order.java`, kindWord: "record", name: "Order", fields: [{ name: "MAXIMUM_LINE_COUNT", type: "int" }, { name: "orderId", type: "String" }, { name: "total", type: "BigDecimal" }], methods: [] },
    { file: `${MODEL}/OrderNotFoundException.java`, kindWord: "class", name: "OrderNotFoundException", extends: ["RuntimeException"], fields: [], methods: [] },
  ],
};

function writeTheShopRepository() {
  const repository = createTemporaryFolder("shape-shop-");
  for (const [filePath, text] of Object.entries(BASE_FILES)) {
    fs.mkdirSync(path.join(repository, path.dirname(filePath)), { recursive: true });
    fs.writeFileSync(path.join(repository, filePath), text);
  }
  return repository;
}

const readTheModelFolder = () => new ShapeAbstractions(readShapeModel(THE_ORDER_SHAPE), writeTheShopRepository(), "order.json").buildReviewAbstractions()
  .abstractions.find(abstraction => abstraction.displayName === MODEL);

const readSectionLines = (abstraction, sectionName) => (abstraction.slice.sections.find(section => section.section === sectionName) || { lines: [] }).lines;

test("should give a folder of a shape run its module root, read with no code graph", () => {
  const model = readTheModelFolder();

  assert.deepEqual(readSectionLines(model, "moduleRoot"), [`root: ${ORDERS} · found as: the folder 1 segment below the folder that holds the application class · this folder: inside the root`]);
});

test("should give a folder of a shape run its place in the module shape", () => {
  const model = readTheModelFolder();

  assert.equal(readSectionLines(model, "moduleShape")[0], "this folder: hidden behind the boundary");
});

test("should give the tree head of a created record its components and leave out its constants", () => {
  const treeLines = readSectionLines(readTheModelFolder(), "moduleTree");

  assert.ok(treeLines.includes(`${MODEL}/Order.java · exposes record Order(orderId: String, total: BigDecimal)`), treeLines.join("\n"));
  assert.ok(treeLines.includes(`${MODEL}/OrderNotFoundException.java · exposes class OrderNotFoundException extends RuntimeException`), treeLines.join("\n"));
});
