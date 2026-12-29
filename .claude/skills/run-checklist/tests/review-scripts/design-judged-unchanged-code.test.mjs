import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { listCodeJudgedUnchanged } = await import(path.join(designScripts, "round/JudgedUnchangedCode.mjs"));
const { DesignModel } = await import(path.join(designScripts, "model/DesignModel.mjs"));

// A shop change: the cart is unchanged in the model, and its class judge reads the head of the order type as context.
const CART_FILE = "src/main/java/org/example/shop/cart/Cart.java";

const ORDER_FILE = "src/main/java/org/example/shop/order/Order.java";

const CART = { file: CART_FILE, kindWord: "class", name: "Cart", fields: [], methods: [{ name: "addItem", parameters: [{ name: "item", type: "Item" }], returns: "void" }] };

const createModel = (cart = CART) => ({ version: 1, folders: [], classes: [cart], decisions: { findings: [] } });

const createCartCode = ({ id = "U3", orderHeadLine = 4, orderHead = "placeOrder(cart: Cart): Order", furtherLines = [] } = {}) => ({
  id,
  abstractionId: `A${id.slice(1)}`,
  displayName: "Cart",
  scale: "CLASS",
  path: CART_FILE,
  lines: { from: 1, to: 3 },
  judgeType: "judge-simplicity-class",
  checks: [{ id: "S2" }, { id: "S5" }],
  judgeFile: [`### ${id} · class \`Cart\``, "--- ownLines", "1: class Cart {", "2: addItem(item: Item): void", "3: }", "--- shapeTypeHeads", `${ORDER_FILE}:${orderHeadLine}: ${orderHead}`, ...furtherLines].join("\n"),
});

const createCartResult = check => ({ ruleId: check, properties: { abstraction: "Cart", scale: "class", check }, message: { text: "Cart: a part with no name." } });

// 1 shape run folder as an earlier version of the review leaves it, with the file of each judge.
const writeTheShapeRun = (resultsFolder, run, { codeUnderReview, model = createModel(), paths = [], results = [] }) => {
  const runFolder = path.join(resultsFolder, "shape-runs", String(run));
  fs.mkdirSync(runFolder, { recursive: true });
  fs.writeFileSync(path.join(runFolder, "prepare.json"), JSON.stringify({ mode: "SHAPE", filter: { judges: ["judge-simplicity-class"], paths, scales: [] }, codeUnderReview }));
  fs.mkdirSync(path.join(runFolder, "code-under-review"));
  for (const { id, judgeType, judgeFile } of codeUnderReview) if (judgeFile !== undefined) fs.writeFileSync(path.join(runFolder, "code-under-review", `${id}-${judgeType}.md`), judgeFile);
  fs.writeFileSync(path.join(runFolder, "shape-model.json"), JSON.stringify(model));
  fs.writeFileSync(path.join(runFolder, "review.md"), "# Review\n");
  fs.writeFileSync(path.join(runFolder, "review.sarif"), JSON.stringify({ runs: [{ results }] }));
  return runFolder;
};

const listForTheSecondRun = (resultsFolder, { codeUnderReview = [createCartCode({ id: "U7", orderHeadLine: 6 })], model = createModel() } = {}) => listCodeJudgedUnchanged({
  runFolder: writeTheShapeRun(resultsFolder, 2, { codeUnderReview, model }),
  shapeModel: new DesignModel(model),
  run: 2,
  readShapeRunFolder: run => path.join(resultsFolder, "shape-runs", String(run)),
});

test("should list the code that a whole shape run before judged as it stands and kept nothing on, also where a line of its context moved", () => {
  // given
  const resultsFolder = createTemporaryFolder("judged-unchanged-");
  writeTheShapeRun(resultsFolder, 1, { codeUnderReview: [createCartCode()] });

  // when
  const judgedUnchanged = listForTheSecondRun(resultsFolder);

  // then
  assert.deepEqual(judgedUnchanged, [{ id: "U7", run: 1 }]);
});

test("should not list the code when the context its judge reads changed since the whole shape run before", () => {
  // given
  const resultsFolder = createTemporaryFolder("judged-unchanged-");
  writeTheShapeRun(resultsFolder, 1, { codeUnderReview: [createCartCode()] });

  // when
  const judgedUnchanged = listForTheSecondRun(resultsFolder, { codeUnderReview: [createCartCode({ id: "U7", orderHead: "placeOrder(cart: Cart, coupon: Coupon): Order" })] });

  // then
  assert.deepEqual(judgedUnchanged, []);
});

test("should not list the code when its class changed in the shape model since the whole shape run before", () => {
  // given
  const resultsFolder = createTemporaryFolder("judged-unchanged-");
  writeTheShapeRun(resultsFolder, 1, { codeUnderReview: [createCartCode()] });
  const changedCart = { ...CART, methods: [...CART.methods, { visibility: "private", name: "checkStock", parameters: [{ name: "item", type: "Item" }], returns: "boolean" }] };

  // when
  const judgedUnchanged = listForTheSecondRun(resultsFolder, { model: createModel(changedCart) });

  // then
  assert.deepEqual(judgedUnchanged, []);
});

test("should not list the code when the whole shape run before kept a result on it, also of a judge of another track", () => {
  // given
  const resultsFolder = createTemporaryFolder("judged-unchanged-");
  writeTheShapeRun(resultsFolder, 1, { codeUnderReview: [createCartCode()], results: [createCartResult("CP4")] });

  // when
  const judgedUnchanged = listForTheSecondRun(resultsFolder);

  // then
  assert.deepEqual(judgedUnchanged, []);
});

test("should not list the code when the shape run before judged only the paths of a round", () => {
  // given
  const resultsFolder = createTemporaryFolder("judged-unchanged-");
  writeTheShapeRun(resultsFolder, 1, { codeUnderReview: [createCartCode()], paths: [CART_FILE] });

  // when
  const judgedUnchanged = listForTheSecondRun(resultsFolder);

  // then
  assert.deepEqual(judgedUnchanged, []);
});

// The variable judge judges the fields of the cart together, and each result names 1 field.
const createCartFieldsCode = id => ({ id, displayName: "Cart#items, total", name: "items, total", enclosing: "Cart", scale: "VARIABLE", path: CART_FILE, judgeType: "judge-simplicity-variable", checks: [{ id: "S2" }], judgeFile: `### ${id} · fields\n2: items: List<Item>\n3: total: Money` });

test("should not list the code of fields judged together when the whole shape run before kept a result on 1 of them", () => {
  // given
  const resultsFolder = createTemporaryFolder("judged-unchanged-");
  const totalResult = { ruleId: "S2", properties: { abstraction: "Cart#total", scale: "variable", check: "S2" }, message: { text: "Cart#total: a name that predicts a sum of the items." } };
  writeTheShapeRun(resultsFolder, 1, { codeUnderReview: [createCartFieldsCode("U4")], results: [totalResult] });

  // when
  const judgedUnchanged = listForTheSecondRun(resultsFolder, { codeUnderReview: [createCartFieldsCode("U9")] });

  // then
  assert.deepEqual(judgedUnchanged, []);
});

test("should list the code of fields judged together when the whole shape run before kept nothing on any of them", () => {
  // given
  const resultsFolder = createTemporaryFolder("judged-unchanged-");
  writeTheShapeRun(resultsFolder, 1, { codeUnderReview: [createCartFieldsCode("U4")] });

  // when
  const judgedUnchanged = listForTheSecondRun(resultsFolder, { codeUnderReview: [createCartFieldsCode("U9")] });

  // then
  assert.deepEqual(judgedUnchanged, [{ id: "U9", run: 1 }]);
});

test("should not list the code when 1 more line of it changed", () => {
  // given
  const resultsFolder = createTemporaryFolder("judged-unchanged-");
  writeTheShapeRun(resultsFolder, 1, { codeUnderReview: [createCartCode({ furtherLines: ["Changed lines: 1, 2"] })] });

  // when
  const judgedUnchanged = listForTheSecondRun(resultsFolder, { codeUnderReview: [createCartCode({ id: "U7", furtherLines: ["Changed lines: 1, 2, 3"] })] });

  // then
  assert.deepEqual(judgedUnchanged, []);
});

test("should not list the code when a number of the code itself changed", () => {
  // given
  const resultsFolder = createTemporaryFolder("judged-unchanged-");
  writeTheShapeRun(resultsFolder, 1, { codeUnderReview: [createCartCode({ furtherLines: ["12: return {orders:3}"] })] });

  // when
  const judgedUnchanged = listForTheSecondRun(resultsFolder, { codeUnderReview: [createCartCode({ id: "U7", furtherLines: ["12: return {orders:9}"] })] });

  // then
  assert.deepEqual(judgedUnchanged, []);
});

test("should not list the code when the file of its judge is missing, because nothing tells whether it changed", () => {
  // given
  const resultsFolder = createTemporaryFolder("judged-unchanged-");
  writeTheShapeRun(resultsFolder, 1, { codeUnderReview: [createCartCode()] });

  // when
  const judgedUnchanged = listForTheSecondRun(resultsFolder, { codeUnderReview: [{ ...createCartCode({ id: "U7" }), judgeFile: undefined }] });

  // then
  assert.deepEqual(judgedUnchanged, []);
});

const PLACE_LIST_FILE = "U3-judge-simplicity-class-places.md";

const writePlaceList = (resultsFolder, run, text) => fs.writeFileSync(path.join(resultsFolder, "shape-runs", String(run), "code-under-review", PLACE_LIST_FILE), text);

test("should not list the code when a second file that the judge file names changed", () => {
  // given
  const resultsFolder = createTemporaryFolder("judged-unchanged-");
  const furtherLines = [`Place list: /runs/code-under-review/${PLACE_LIST_FILE} · 2 lines · 1 page`];
  writeTheShapeRun(resultsFolder, 1, { codeUnderReview: [createCartCode({ furtherLines })] });
  writePlaceList(resultsFolder, 1, "src/Order.java:4: cart.addItem(item)");
  const runFolder = writeTheShapeRun(resultsFolder, 2, { codeUnderReview: [createCartCode({ furtherLines })] });
  writePlaceList(resultsFolder, 2, "src/Order.java:4: cart.addGift(item)");

  // when
  const judgedUnchanged = listCodeJudgedUnchanged({ runFolder, shapeModel: new DesignModel(createModel()), run: 2, readShapeRunFolder: run => path.join(resultsFolder, "shape-runs", String(run)) });

  // then
  assert.deepEqual(judgedUnchanged, []);
});
