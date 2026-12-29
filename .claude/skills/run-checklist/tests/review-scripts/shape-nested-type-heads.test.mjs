import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readShapeModel } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { ShapeAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/shape/ShapeAbstractions.mjs"));

const API = "src/main/java/org/shop/orders/app/api";

const THE_PLACEMENT_SHAPE = {
  version: 1,
  folders: [{ path: API, kind: "created", innerAbstractions: [{ name: "ApiForOrderPlacement.java", kind: "created" }, { name: "Receipt.java", kind: "created" }] }],
  classes: [
    { file: `${API}/ApiForOrderPlacement.java`, kindWord: "interface", name: "ApiForOrderPlacement", fields: [], methods: [{ name: "placeOrder", parameters: [{ name: "cartId", type: "String" }], returns: "OrderPlacement" }, { name: "printReceipt", parameters: [{ name: "orderId", type: "String" }], returns: "Receipt" }] },
    { file: `${API}/ApiForOrderPlacement.java`, kindWord: "record", name: "ApiForOrderPlacement.OrderPlacement", fields: [{ name: "orderId", type: "String" }, { name: "isConfirmationSent", type: "boolean" }], methods: [] },
    { file: `${API}/ApiForOrderPlacement.java`, kindWord: "record", name: "ApiForOrderPlacement.Receipt", fields: [{ name: "lines", type: "List<String>" }], methods: [] },
    { file: `${API}/Receipt.java`, kindWord: "record", name: "Receipt", fields: [{ name: "total", type: "BigDecimal" }], methods: [] },
  ],
};

const listEveryAbstraction = abstractions => abstractions.flatMap(abstraction => [abstraction, ...listEveryAbstraction(abstraction.innerAbstractions || [])]);

const readTheShapeTypeHeadsOf = displayName => listEveryAbstraction(new ShapeAbstractions(readShapeModel(THE_PLACEMENT_SHAPE), createTemporaryFolder("shape-nested-"), "placement.json").buildReviewAbstractions().abstractions)
  .find(abstraction => abstraction.displayName === displayName)
  .slice.sections.find(section => section.section === "shapeTypeHeads")?.lines ?? [];

const readTheShapeTypeHeadsOfTheApi = () => readTheShapeTypeHeadsOf("ApiForOrderPlacement");

test("should give a class the head of a nested type that its lines name by the name after the last dot", () => {
  const heads = readTheShapeTypeHeadsOfTheApi();

  assert.ok(heads.some(line => line.endsWith("record ApiForOrderPlacement.OrderPlacement {")), heads.join("\n"));
  assert.ok(heads.some(line => line.endsWith("isConfirmationSent: boolean")), heads.join("\n"));
});

test("should give the head of the type of the same full name where a nested type shares its last name", () => {
  const heads = readTheShapeTypeHeadsOfTheApi();

  assert.ok(heads.includes(`${API}/Receipt.java:1: record Receipt {`), heads.join("\n"));
  assert.equal(heads.some(line => line.endsWith("record ApiForOrderPlacement.Receipt {")), false);
});

test("should give a nested type no head of its own, which its lines name by the name after the last dot", () => {
  const heads = readTheShapeTypeHeadsOf("ApiForOrderPlacement.OrderPlacement");

  assert.equal(heads.some(line => line.endsWith("record ApiForOrderPlacement.OrderPlacement {")), false, heads.join("\n"));
});

const THE_SPLIT_SHAPE = {
  version: 1,
  folders: [{ path: API, kind: "created", innerAbstractions: [{ name: "ApiForOrderSplit.java", kind: "created" }] }],
  classes: [
    { file: `${API}/ApiForOrderSplit.java`, kindWord: "interface", name: "ApiForOrderSplit", fields: [], methods: [{ name: "splitOrder", parameters: [{ name: "orderId", type: "String" }], returns: "SplitOrder" }] },
    { file: `${API}/ApiForOrderSplit.java`, kindWord: "record", name: "ApiForOrderSplit.SplitOrder", fields: [{ name: "orderId", type: "String" }, { name: "remainingOrder", type: "SplitOrder" }], methods: [] },
  ],
};

test("should give the fields of a nested type no head of that type, which their lines name by the name after the last dot", () => {
  const fieldGroup = listEveryAbstraction(new ShapeAbstractions(readShapeModel(THE_SPLIT_SHAPE), createTemporaryFolder("shape-nested-"), "split.json").buildReviewAbstractions().abstractions)
    .find(abstraction => abstraction.scale === "VARIABLE" && abstraction.enclosingTypeName === "ApiForOrderSplit.SplitOrder");
  const headLines = fieldGroup.slice.sections.filter(section => section.section === "shapeTypeHeads").flatMap(section => section.lines);

  assert.equal(headLines.some(line => line.endsWith("record ApiForOrderSplit.SplitOrder {")), false, headLines.join("\n"));
});
