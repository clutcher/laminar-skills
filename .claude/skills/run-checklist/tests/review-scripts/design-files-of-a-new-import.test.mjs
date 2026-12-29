import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));
const { listMigrationSteps, MIGRATION_STAGES } = await import(path.join(scripts, "migration/MigrationSteps.mjs"));
const { findStepFileKindDefects } = await import(path.join(scripts, "migration/StepFileKinds.mjs"));

const TYPESCRIPT_SHOP = {
  language: "TypeScript",
  oldFile: "src/cart/Order.ts",
  newFile: "src/orders/Order.ts",
  cartFile: "src/cart/Cart.ts",
  texts: {
    "src/cart/Order.ts": "export class Order {\n  constructor(readonly total: number) {}\n}\n",
    "src/cart/Cart.ts": "import { Order } from \"./Order\";\n\nexport class Cart {\n  private order: Order;\n  placeOrder(total: number): Order { return this.order; }\n}\n",
    "src/shipping/Shipment.ts": "import {\n  Order,\n} from \"../cart/Order\";\n\nexport class Shipment {\n  constructor(readonly order: Order) {}\n}\n",
  },
  shipmentFile: "src/shipping/Shipment.ts",
};

const JAVASCRIPT_SHOP = {
  language: "JavaScript",
  oldFile: "src/cart/Order.mjs",
  newFile: "src/orders/Order.mjs",
  cartFile: "src/cart/Cart.mjs",
  texts: {
    "src/cart/Order.mjs": "export class Order {\n  constructor(total) {\n    this.total = total;\n  }\n}\n",
    "src/cart/Cart.mjs": "import { Order } from \"./Order.mjs\";\n\nexport class Cart {\n  constructor(order) {\n    this.order = order;\n  }\n\n  placeOrder(total) {\n    return new Order(total);\n  }\n}\n",
    "src/shipping/Shipment.mjs": "import {\n  Order,\n} from \"../cart/Order.mjs\";\n\nexport class Shipment {\n  startShipment() {\n    return new Order(1);\n  }\n}\n",
  },
  shipmentFile: "src/shipping/Shipment.mjs",
};

const JAVA_SHOP = {
  language: "Java",
  oldFile: "src/main/java/shop/cart/Order.java",
  newFile: "src/main/java/shop/orders/Order.java",
  cartFile: "src/main/java/shop/cart/Cart.java",
  texts: {
    "src/main/java/shop/cart/Order.java": "package shop.cart;\n\npublic record Order(int total) {\n}\n",
    "src/main/java/shop/cart/Cart.java": "package shop.cart;\n\npublic class Cart {\n  private Order order;\n\n  public Order placeOrder(int total) { return order; }\n}\n",
    "src/main/java/shop/shipping/Shipment.java": "package shop.shipping;\n\nimport shop.cart.*;\n\npublic class Shipment {\n  private Order order;\n}\n",
  },
  shipmentFile: "src/main/java/shop/shipping/Shipment.java",
};

const SHOPS = [TYPESCRIPT_SHOP, JAVASCRIPT_SHOP, JAVA_SHOP];

const createRepository = texts => {
  const repositoryRoot = createTemporaryFolder("files-of-a-new-import-");
  for (const [file, text] of Object.entries(texts)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return repositoryRoot;
};

const createCommittedRepository = texts => {
  const repositoryRoot = createRepository(texts);
  for (const words of [["init", "-q"], ["add", "."], ["-c", "user.name=Shop", "-c", "user.email=shop@shop.example", "commit", "-qm", "the shop"]]) execFileSync("git", ["-C", repositoryRoot, ...words]);
  return repositoryRoot;
};

const createTree = texts => readCurrentTree(createRepository(texts));

const createModifiedFolder = file => ({ path: path.posix.dirname(file), kind: "modified", innerAbstractions: [{ name: path.posix.basename(file), kind: "modified" }] });

const createMovedOrderFolder = ({ oldFile, newFile }) => ({ path: path.posix.dirname(newFile), kind: "created", innerAbstractions: [{ name: path.posix.basename(newFile), kind: "moved", oldPath: oldFile }] });

const createMovedOrder = ({ language, newFile }) => ({ file: newFile, kindWord: language === "Java" ? "record" : "class", name: "Order", exposed: true, fields: [{ name: "total", type: language === "Java" ? "int" : "number" }], methods: [] });

const UNCHANGED_PLACE_ORDER = { visibility: "public", name: "placeOrder", unchanged: true };

const createCart = ({ language, cartFile }, placeOrder = UNCHANGED_PLACE_ORDER) => ({
  file: cartFile, kindWord: "class", name: "Cart", exposed: true, does: "computes",
  fields: [{ name: "order", type: "Order" }],
  methods: [{ parameters: [{ name: "total", type: language === "Java" ? "int" : "number" }], returns: "Order", ...placeOrder }],
});

const createModelOfTheMove = (shop, { folders = [], classes = [], decisions = {} } = {}) => createDesignModel({ version: 1, folders: [createMovedOrderFolder(shop), ...folders], classes: [createMovedOrder(shop), ...classes], decisions });

const listChangedMemberSteps = steps => steps.filter(step => step.stage === MIGRATION_STAGES.CHANGED_MEMBERS);

const findMoveStep = (steps, { oldFile }) => steps.find(step => step.says.startsWith(`moves ${oldFile} to `));

for (const shop of SHOPS) {
  test(`should only update the import of a listed file when a file it imports moves in ${shop.language}`, () => {
    // given
    const model = createModelOfTheMove(shop, { folders: [createModifiedFolder(shop.cartFile)], classes: [createCart(shop)] });

    // when
    const steps = listMigrationSteps(model, createTree(shop.texts));

    // then
    assert.deepEqual(steps.filter(step => step.files.includes(shop.cartFile)).map(step => step.stage), [MIGRATION_STAGES.MOVES_AND_RENAMES]);
    assert.match(findMoveStep(steps, shop).says, new RegExp(`; updates the imports of .*${shop.cartFile}`));
  });

  test(`should keep the step of a changed signature when a file it imports moves too in ${shop.language}`, () => {
    // given
    const placeOrderForACustomer = { visibility: "public", name: "placeOrder", parameters: [{ name: "customerId", type: "String" }] };
    const model = createModelOfTheMove(shop, { folders: [createModifiedFolder(shop.cartFile)], classes: [createCart(shop, placeOrderForACustomer)] });

    // when
    const steps = listMigrationSteps(model, createTree(shop.texts));

    // then
    assert.deepEqual(listChangedMemberSteps(steps).map(step => step.says), ["changes the fields and method signatures of Cart to those of the model"]);
  });

  test(`should ask for no listing of a file that only gets a new import in ${shop.language}`, () => {
    // given
    const model = createModelOfTheMove(shop);
    const tree = createTree(shop.texts);

    // when
    const steps = listMigrationSteps(model, tree);
    const defects = findStepFileKindDefects(model, steps, null, tree);

    // then
    assert.deepEqual(defects, []);
    assert.ok(findMoveStep(steps, shop).says.includes(shop.cartFile));
    assert.ok(findMoveStep(steps, shop).says.includes(shop.shipmentFile));
  });
}

test("should keep the step of a file when the model adds a field to it beside the new import", () => {
  // given
  const cart = createCart(TYPESCRIPT_SHOP);
  cart.fields.push({ name: "customerId", type: "string" });
  const model = createModelOfTheMove(TYPESCRIPT_SHOP, { folders: [createModifiedFolder(TYPESCRIPT_SHOP.cartFile)], classes: [cart] });

  // when
  const steps = listMigrationSteps(model, createTree(TYPESCRIPT_SHOP.texts));

  // then
  assert.equal(listChangedMemberSteps(steps).length, 1);
});

test("should say that a listed file keeps its fields and signatures when a file moves that it does not import", () => {
  // given
  const discountFile = "src/orders/Discount.ts";
  const discount = { file: discountFile, kindWord: "class", name: "Discount", exposed: true, fields: [{ name: "percent", type: "number" }], methods: [] };
  const model = createModelOfTheMove(TYPESCRIPT_SHOP, { folders: [createModifiedFolder(discountFile)], classes: [discount] });
  const tree = createTree({ ...TYPESCRIPT_SHOP.texts, [discountFile]: "export class Discount {\n  constructor(readonly percent: number) {}\n}\n" });

  // when
  const steps = listMigrationSteps(model, tree);

  // then
  assert.deepEqual(listChangedMemberSteps(steps).map(step => step.says), [`changes no field and no method signature of Discount, only an import of ${discountFile} where a file it imports moves`]);
});

test("should keep the step of a file when a created file takes a part of its code", () => {
  // given
  const model = createModelOfTheMove(TYPESCRIPT_SHOP, {
    folders: [{ path: "src/cart", kind: "modified", innerAbstractions: [{ name: "Cart.ts", kind: "modified" }, { name: "CartLine.ts", kind: "created", oldPath: TYPESCRIPT_SHOP.cartFile }] }],
    classes: [createCart(TYPESCRIPT_SHOP), { file: "src/cart/CartLine.ts", kindWord: "class", name: "CartLine", exposed: true, fields: [], methods: [] }],
  });

  // when
  const steps = listMigrationSteps(model, createTree(TYPESCRIPT_SHOP.texts));

  // then
  assert.deepEqual(listChangedMemberSteps(steps).map(step => step.says), ["changes the fields and method signatures of Cart to those of the model"]);
});

test("should find an importer in a hidden folder when the tree is a commit", () => {
  // given
  const hiddenFile = ".storybook/order.ts";
  const repositoryRoot = createCommittedRepository({ ...TYPESCRIPT_SHOP.texts, [hiddenFile]: "import { Order } from \"../src/cart/Order\";\nexport const order = new Order(1);\n" });

  // when
  const steps = listMigrationSteps(createModelOfTheMove(TYPESCRIPT_SHOP), readCurrentTree(repositoryRoot, "HEAD"));

  // then
  assert.ok(findMoveStep(steps, TYPESCRIPT_SHOP).says.includes(hiddenFile));
});

test("should put a document into the step of the documents with its old path and into no step of the move", () => {
  // given
  const documentFile = "docs/plans/orders.md";
  const agentFile = "agents/order-reader.md";
  const tree = createTree({
    ...TYPESCRIPT_SHOP.texts,
    [documentFile]: "The Order stands in src/cart/Order.ts today.\n\nimport { Order } from \"./Order\"\n",
    [agentFile]: "You read each Order of the shop.\n",
  });
  const model = createModelOfTheMove(TYPESCRIPT_SHOP);

  // when
  const steps = listMigrationSteps(model, tree);

  // then
  assert.deepEqual(steps.filter(step => step.files.some(file => file.endsWith(".md"))).map(step => step.says), [`updates the documents that still hold a name this group renames or removes: ${documentFile} line 1 (src/cart/Order.ts)`]);
  assert.deepEqual(findStepFileKindDefects(model, steps, null, tree), []);
});

test("should put a document into no step of a renamed class but the step of the documents", () => {
  // given
  const documentFile = "docs/orders.md";
  const tree = createTree({ ...TYPESCRIPT_SHOP.texts, "src/cart/OrderStore.ts": "export class OrderStore {\n  findOrder(): Order {}\n}\n", [documentFile]: "The OrderStore calls findOrder.\n" });
  const model = createDesignModel({
    version: 1,
    folders: [{ path: "src/cart", kind: "modified", innerAbstractions: [{ name: "OrderStore.ts", kind: "modified" }] }],
    classes: [{ file: "src/cart/OrderStore.ts", kindWord: "class", name: "PlacedOrders", oldName: "OrderStore", exposed: true, fields: [], methods: [], removed: ["findOrder"] }],
    decisions: {},
  });

  // when
  const steps = listMigrationSteps(model, tree);

  // then
  assert.deepEqual(steps.filter(step => step.files.includes(documentFile)).map(step => step.stage), [MIGRATION_STAGES.BODIES]);
});

test("should ask for the listing of a file when its new import closes a circle of folders", () => {
  // given
  const model = createModelOfTheMove(TYPESCRIPT_SHOP, {
    folders: [{ path: "src/cart", kind: "unchanged", innerAbstractions: [{ name: "Discount.ts", kind: "unchanged" }] }],
    classes: [{ file: "src/cart/Discount.ts", kindWord: "class", name: "Discount", fields: [], methods: [] }],
  });
  model.classes[0].fields.push({ name: "discount", type: "Discount" });
  const tree = createTree({ ...TYPESCRIPT_SHOP.texts, "src/cart/Discount.ts": "export class Discount {}\n" });

  // when
  const defects = findStepFileKindDefects(model, listMigrationSteps(model, tree), null, tree);

  // then
  assert.deepEqual(defects.map(defect => defect.code), ["step-on-unlisted-file"]);
  assert.ok(defects[0].sentence.includes(TYPESCRIPT_SHOP.cartFile));
  assert.ok(!defects[0].sentence.includes(TYPESCRIPT_SHOP.shipmentFile));
});

const HEXAGONAL_SHOP = "src/main/java/shop/app";

const createHexagonalMove = newFolder => {
  const shop = { ...JAVA_SHOP, oldFile: `${HEXAGONAL_SHOP}/domain/cart/Order.java`, newFile: `${newFolder}/Order.java` };
  const cartFile = `${HEXAGONAL_SHOP}/domain/cart/Cart.java`;
  const tree = createTree({ [shop.oldFile]: "package shop.app.domain.cart;\npublic record Order(int total) {}\n", [cartFile]: "package shop.app.domain.cart;\npublic class Cart { private Order order; }\n", [`${HEXAGONAL_SHOP}/api/OrderDesk.java`]: "package shop.app.api;\npublic interface OrderDesk {}\n" });
  const model = createModelOfTheMove(shop, { folders: [{ path: `${HEXAGONAL_SHOP}/api`, kind: "unchanged", innerAbstractions: [] }] });
  return { cartFile, defects: findStepFileKindDefects(model, listMigrationSteps(model, tree), null, tree) };
};

test("should ask for the listing of a file when its new import breaks the zone order", () => {
  // when
  const { cartFile, defects } = createHexagonalMove("src/main/java/shop/out/orders");

  // then
  assert.deepEqual(defects.map(defect => defect.code), ["step-on-unlisted-file"]);
  assert.ok(defects[0].sentence.includes(cartFile));
});

test("should ask for no listing of a file when its new import stays inside its zone", () => {
  // when
  const { defects } = createHexagonalMove(`${HEXAGONAL_SHOP}/domain/orders`);

  // then
  assert.deepEqual(defects, []);
});

test("should update the imports of the files that use a function when the function moves into a new file", () => {
  // given
  const pricesFile = "src/orders/Prices.mjs";
  const tree = createTree({
    "src/orders/OrderTexts.mjs": "export const formatOrder = order => `${order}`;\nexport const computePrice = order => order.total;\n",
    "src/cart/Cart.mjs": "import { computePrice } from \"../orders/OrderTexts.mjs\";\nexport const priceCart = order => computePrice(order);\n",
    "src/shipping/Shipment.mjs": "import { formatOrder } from \"../orders/OrderTexts.mjs\";\nexport const printShipment = order => formatOrder(order);\n",
  });
  const model = createDesignModel({
    version: 1,
    folders: [{ path: "src/orders", kind: "modified", innerAbstractions: [{ name: "OrderTexts.mjs", kind: "modified" }, { name: "Prices.mjs", kind: "created", oldPath: "src/orders/OrderTexts.mjs" }] }],
    classes: [
      { file: "src/orders/OrderTexts.mjs", kindWord: "file", name: "OrderTexts", exposed: true, fields: [], methods: [{ visibility: "public", name: "formatOrder", parameters: [{ name: "order" }], unchanged: true }], removed: ["computePrice"] },
      { file: pricesFile, kindWord: "file", name: "Prices", exposed: true, fields: [], methods: [{ visibility: "public", name: "computePrice", parameters: [{ name: "order" }] }] },
    ],
    decisions: {},
  });

  // when
  const steps = listMigrationSteps(model, tree);

  // then
  assert.match(steps.find(step => step.says.startsWith(`creates ${pricesFile}`)).says, /; updates the imports of src\/cart\/Cart\.mjs$/);
  assert.deepEqual(findStepFileKindDefects(model, steps, null, tree), []);
});
