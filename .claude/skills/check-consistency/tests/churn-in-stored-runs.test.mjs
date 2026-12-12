import { createTemporaryFolder } from "../../run-checklist/tests/review-scripts/temporary-folders.mjs";
import { PROJECTS_FOLDER_PATH, findRepositoryRoot } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const consistencyFolder = path.resolve(here, "../scripts");
const findChurnScript = path.join(consistencyFolder, "find-churn.mjs");

const { ACTIONS, findActionOfText } = await import(path.join(consistencyFolder, "churn/ActionsOfText.mjs"));
const { findChurnRows } = await import(path.join(consistencyFolder, "churn/ChurnSearch.mjs"));

const CART_FILE = "shop/src/main/java/org/shop/cart/CartService.java";
const ORDER_FILE = "shop/src/main/java/org/shop/order/OrderService.java";

const createMethod = (name, extra = {}) => ({ name, visibility: "public", parameters: [], returns: "void", ...extra });

const createShapeModel = (classes) => ({ version: 1, classes });

const createSarif = (results) => ({ version: "2.1.0", runs: [{ results }] });

const createSarifResult = ({ checkId, member, file, startLine, endLine, scale = "METHOD" }) => ({
  ruleId: checkId,
  message: { text: `${checkId} on ${member}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: file }, region: { startLine, endLine } }, logicalLocations: [{ fullyQualifiedName: member }] }],
  properties: { scale, check: checkId },
});

const writeJson = (filePath, value) => {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(value));
};

const writeShapeRun = (designFolder, runNumber, { model, sarifResults = [] }) => {
  writeJson(path.join(designFolder, "shape-runs", String(runNumber), "shape-model.json"), model);
  writeJson(path.join(designFolder, "shape-runs", String(runNumber), "review.sarif"), createSarif(sarifResults));
};

const createDesignFolder = () => path.join(createTemporaryFolder("churn-design-"), "order-design");

const findRowsOfKind = (rows, kindStart) => rows.filter((row) => row.kind.startsWith(kindStart));

test("should read the action of a finding when its words ask for it", () => {
  assert.equal(findActionOfText("Fix: decide both in 1 closed switch, such as a switch in shipOrder."), ACTIONS.MERGE);
  assert.equal(findActionOfText("The helper is over-extracted; inline it into its caller."), ACTIONS.INLINE);
  assert.equal(findActionOfText("The loop holds an unnamed part that picks the carrier."), ACTIONS.EXTRACT);
  assert.equal(findActionOfText("addItems and its helper are still public while their only caller is in the same package, so both can be package-private."), ACTIONS.MAKE_PRIVATE);
  assert.equal(findActionOfText("Inline the text read in 1 place: the rule says a text used in 1 place is never a constant."), ACTIONS.INLINE_CONSTANT);
  assert.equal(findActionOfText("code-review naming: the parameter still says the old word."), ACTIONS.RENAME);
});

test("should read no action when only a code name holds the word", () => {
  assert.equal(findActionOfText("countSplitOffItems feeds the total of mergeCartsOfCustomer."), null);
});

test("should list a rename back and a rename to a third name when the model renames a field 3 times", () => {
  const designFolder = createDesignFolder();
  const cartWith = (fieldName, oldName) => createShapeModel([{ name: "CartService", file: CART_FILE, fields: [{ name: fieldName, type: "Supplier<UUID>", ...(oldName ? { oldName } : {}) }], methods: [] }]);
  writeShapeRun(designFolder, 1, { model: cartWith("cartIdSupplier") });
  writeShapeRun(designFolder, 2, { model: cartWith("idSupplier", "cartIdSupplier") });
  writeShapeRun(designFolder, 3, { model: cartWith("lineIdSupplier", "cartIdSupplier") });
  writeShapeRun(designFolder, 4, { model: cartWith("cartIdSupplier") });

  const rows = findChurnRows({ designs: [designFolder], reviews: [] });

  assert.deepEqual(findRowsOfKind(rows, "rename to a third name").map((row) => row.second.action), ["rename idSupplier to lineIdSupplier"]);
  assert.deepEqual(findRowsOfKind(rows, "rename back").map((row) => [row.second.action, row.second.round]), [["rename lineIdSupplier to cartIdSupplier", "order-design shape run 4"]]);
});

test("should list a rename back to the base name when a member first seen renamed takes its oldName again", () => {
  const designFolder = createDesignFolder();
  const orderWith = (field) => createShapeModel([{ name: "OrderService", file: ORDER_FILE, fields: [field], methods: [] }]);
  writeShapeRun(designFolder, 1, { model: orderWith({ name: "idSupplier", oldName: "orderIdSupplier", type: "Supplier<UUID>" }) });
  writeShapeRun(designFolder, 2, { model: orderWith({ name: "orderIdSupplier", type: "Supplier<UUID>" }) });

  const rows = findRowsOfKind(findChurnRows({ designs: [designFolder], reviews: [] }), "rename back");

  assert.deepEqual(rows.map((row) => [row.first.round, row.first.action, row.second.action]), [["order-design shape run 1", "rename orderIdSupplier to idSupplier", "rename idSupplier to orderIdSupplier"]]);
});

test("should list a member made private and then public again", () => {
  const designFolder = createDesignFolder();
  const orderWith = (visibility) => createShapeModel([{ name: "OrderService", file: ORDER_FILE, fields: [], methods: [createMethod("cancelOrder", { visibility })] }]);
  writeShapeRun(designFolder, 1, { model: orderWith("public") });
  writeShapeRun(designFolder, 2, { model: orderWith("private") });
  writeShapeRun(designFolder, 3, { model: orderWith("public") });

  const rows = findChurnRows({ designs: [designFolder], reviews: [] });

  assert.deepEqual(rows.map((row) => [row.kind, row.member, row.first.action, row.second.action]), [["visibility back and forth", "OrderService#cancelOrder", "public to private", "private to public"]]);
});

test("should list no churn when a method is renamed and a new method takes its old name as the part extracted from it", () => {
  const designFolder = createDesignFolder();
  const orderWith = (methods) => createShapeModel([{ name: "OrderService", file: ORDER_FILE, fields: [], methods }]);
  writeShapeRun(designFolder, 1, { model: orderWith([createMethod("runOrder", { oldName: "cancelOrder", visibility: "protected" })]) });
  writeShapeRun(designFolder, 2, { model: orderWith([createMethod("runOrder", { visibility: "protected" }), createMethod("cancelOrder", { visibility: "private" })]) });
  writeShapeRun(designFolder, 3, { model: orderWith([createMethod("cancelOrder", { visibility: "private" }), createMethod("runOrder", { visibility: "protected" })]) });

  const rows = findChurnRows({ designs: [designFolder], reviews: [] });

  assert.deepEqual(rows, []);
});

test("should list a rename back when a method takes its old name again and no other method carries it", () => {
  const designFolder = createDesignFolder();
  const orderWith = (method) => createShapeModel([{ name: "OrderService", file: ORDER_FILE, fields: [], methods: [method] }]);
  writeShapeRun(designFolder, 1, { model: orderWith(createMethod("runOrder", { oldName: "cancelOrder" })) });
  writeShapeRun(designFolder, 2, { model: orderWith(createMethod("cancelOrder")) });

  const rows = findRowsOfKind(findChurnRows({ designs: [designFolder], reviews: [] }), "rename back");

  assert.deepEqual(rows.map((row) => [row.member, row.second.action]), [["OrderService#cancelOrder", "rename runOrder to cancelOrder"]]);
});

test("should list no visibility churn when 2 constructors of 1 class keep their own visibility", () => {
  const designFolder = createDesignFolder();
  const constructors = [
    createMethod("OrderService", { visibility: "public", parameters: [{ name: "orders", type: "OrderRepository" }] }),
    createMethod("OrderService", { visibility: "private", parameters: [{ name: "orders", type: "OrderRepository" }, { name: "clock", type: "Clock" }] }),
  ];
  writeShapeRun(designFolder, 1, { model: createShapeModel([{ name: "OrderService", file: ORDER_FILE, fields: [], methods: constructors }]) });
  writeShapeRun(designFolder, 2, { model: createShapeModel([{ name: "OrderService", file: ORDER_FILE, fields: [], methods: [...constructors].reverse() }]) });

  const rows = findChurnRows({ designs: [designFolder], reviews: [] });

  assert.deepEqual(rows, []);
});

test("should list the client review against the plugin review when a group check asks to merge what a shape run asked to extract", () => {
  const designFolder = createDesignFolder();
  const shipOrder = createMethod("shipOrder", { body: "switch (order.status()) { case PAID -> log(); default -> wait(); }" });
  writeShapeRun(designFolder, 1, {
    model: createShapeModel([{ name: "OrderService", file: ORDER_FILE, methods: [shipOrder] }]),
    sarifResults: [createSarifResult({ checkId: "S5", member: "OrderService#shipOrder", file: ORDER_FILE, startLine: 20 })],
  });
  writeShapeRun(designFolder, 2, {
    model: createShapeModel([{ name: "OrderService", file: ORDER_FILE, methods: [createMethod("shipOrder", { body: "log(decideShipLevel(order.status()));" }), createMethod("decideShipLevel")] }]),
  });
  const groupFolder = path.join(designFolder, "plans", "1", "self-check", "group-2");
  fs.mkdirSync(path.join(groupFolder, "group-check"), { recursive: true });
  fs.writeFileSync(path.join(groupFolder, "group-check", "review.md"), [
    "## Group check",
    "",
    `1. \`${ORDER_FILE}:31\``,
    "   - code-review correctness (nit): Which statuses log a reason is now decided outside the closed switch. Fix: decide both in 1 closed switch.",
    "   - Direction: fix it inside the bodies or the tests of your group.",
    "",
  ].join("\n"));
  writeJson(path.join(designFolder, "plans", "1", "stops.json"), [{ group: 2, committed: true, stop: { reason: "fix-changes-the-model", at: "OrderService#shipOrder", says: "group check finding 1, code-review correctness: the reason is decided outside the closed switch." } }]);

  const rows = findRowsOfKind(findChurnRows({ designs: [designFolder], reviews: [] }), "opposite actions");

  assert.deepEqual(rows.map((row) => [row.kind, row.member, row.first.source, row.first.action, row.second.source, row.second.action]), [
    ["opposite actions: plugin review / client review", "OrderService#shipOrder", "shape run 1 S5", "extract", "plan 1 group 2 group check code-review #1", "merge"],
    ["opposite actions: design model / client review", "OrderService#shipOrder", "design model (new part OrderService#decideShipLevel)", "extract", "plan 1 group 2 group check code-review #1", "merge"],
  ]);
});

test("should list 2 judges of 1 review run when they flag the same lines in opposite directions", () => {
  const reviewFolder = createTemporaryFolder("churn-review-");
  writeJson(path.join(reviewFolder, "run", "review.sarif"), createSarif([
    createSarifResult({ checkId: "D1", member: "CartService#addItem", file: CART_FILE, startLine: 10, endLine: 14 }),
    createSarifResult({ checkId: "S5", member: "CartService#priceCart", file: CART_FILE, startLine: 12, endLine: 18 }),
  ]));

  const rows = findChurnRows({ designs: [], reviews: [reviewFolder] });

  assert.deepEqual(rows.map((row) => [row.design, row.first.action, row.second.action]), [["reviews", "inline", "extract"]]);
});

test("should refuse to write the rows when the output folder lies inside the repository", () => {
  const repositoryFolder = findRepositoryRoot(here);

  assert.throws(
    () => execFileSync(process.execPath, [findChurnScript, "--review", createTemporaryFolder("churn-review-"), "--out", path.join(repositoryFolder, ".workspace", "churn-output")], { stdio: "pipe" }),
    /never written inside/,
  );
  assert.equal(fs.existsSync(path.join(repositoryFolder, ".workspace", "churn-output")), false);
});

test("should write the rows when the output folder lies under the ignored projects folder", () => {
  const outputFolder = path.join(findRepositoryRoot(here), PROJECTS_FOLDER_PATH, "churn-test-output");

  try {
    execFileSync(process.execPath, [findChurnScript, "--review", createTemporaryFolder("churn-review-"), "--out", outputFolder], { stdio: "pipe" });

    assert.equal(fs.existsSync(path.join(outputFolder, "churn.json")), true);
  } finally {
    fs.rmSync(path.join(findRepositoryRoot(here), PROJECTS_FOLDER_PATH, "churn-test-output"), { recursive: true, force: true });
  }
});
