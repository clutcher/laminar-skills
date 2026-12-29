import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));
const { findPartialRenameDefects } = await import(path.join(scripts, "check/PartialRenames.mjs"));

const ORDERS = "shop/orders/app/domain";

const SHIPPING = "shop/shipping/app/domain";

const ORDER_FILE = `${ORDERS}/Order.java`;

const createTheOrder = (constructorParameterName, otherFields = [], otherParameters = [], otherAssignments = "") => ({
  file: ORDER_FILE,
  kindWord: "class",
  name: "Order",
  exposed: true,
  fields: [{ name: "deliveryAddress", type: "Address", oldName: "shippingAddress" }, ...otherFields],
  methods: [{
    visibility: "public",
    name: "Order",
    parameters: [{ name: constructorParameterName, type: "Address" }, ...otherParameters],
    body: `this.deliveryAddress = ${constructorParameterName};${otherAssignments}`,
  }],
});

const createTheShipmentRequest = folder => ({
  file: `${folder}/ShipmentRequest.java`,
  kindWord: "record",
  name: "ShipmentRequest",
  exposed: true,
  fields: [{ name: "orderId", type: "OrderId" }, { name: "shippingAddress", type: "Address" }],
});

const createTheShipmentPlanner = folder => ({
  file: `${folder}/ShipmentPlanner.java`,
  kindWord: "class",
  name: "ShipmentPlanner",
  exposed: true,
  methods: [{ visibility: "public", name: "planShipment", parameters: [{ name: "order", type: "Order" }], returns: "ShipmentRequest", body: "return new ShipmentRequest(order.id(), order.deliveryAddress());" }],
});

const createTheModel = classes => createDesignModel({
  version: 1,
  folders: [...new Set(classes.map(theClass => path.posix.dirname(theClass.file)))]
    .map(folder => ({ path: folder, kind: "modified", innerAbstractions: classes.filter(theClass => path.posix.dirname(theClass.file) === folder).map(theClass => ({ name: path.posix.basename(theClass.file), kind: "modified" })) })),
  classes,
  decisions: {},
});

const listDefectLines = defects => defects.map(defect => `${defect.code} ${defect.path} ${defect.recheck}`);

test("should report a renamed field whose constructor parameter keeps the old word", () => {
  // given
  const model = createTheModel([createTheOrder("shippingAddress")]);

  // when
  const defects = findPartialRenameDefects(model);

  // then
  assert.deepEqual(listDefectLines(defects), ["partial-rename classes[0].fields[0] true"]);
  assert.equal(defects[0].sentence, "Order.deliveryAddress renames shippingAddress, and shippingAddress, the constructor parameter it is built from, still holds shipping of the old name in the same module; a reader who meets 2 names for 1 value builds no model that holds both, so rename shippingAddress with it, or keep the old name shippingAddress in Order.deliveryAddress, or answer in 1 line why it names another value");
});

test("should not report a renamed field when its constructor parameter is renamed with it", () => {
  // given
  const model = createTheModel([createTheOrder("deliveryAddress")]);

  // when
  const defects = findPartialRenameDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report a field of another class of the same module that the renamed field fills", () => {
  // given
  const model = createTheModel([createTheOrder("deliveryAddress"), createTheShipmentRequest(ORDERS), createTheShipmentPlanner(ORDERS)]);

  // when
  const defects = findPartialRenameDefects(model);

  // then
  assert.deepEqual(listDefectLines(defects), ["partial-rename classes[0].fields[0] true"]);
  assert.match(defects[0].sentence, /and shippingAddress, the name in ShipmentRequest that ShipmentPlanner#planShipment fills with it, still holds shipping/);
});

test("should not report the old word in another module that the renamed field fills", () => {
  // given
  const model = createTheModel([createTheOrder("deliveryAddress"), createTheShipmentRequest(SHIPPING), createTheShipmentPlanner(SHIPPING)]);

  // when
  const defects = findPartialRenameDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should not report a name of another value that shares a word with the old name", () => {
  // given
  const shippingCost = { name: "shippingCost", type: "Money" };
  const costParameter = { name: "shippingCost", type: "Money" };
  const model = createTheModel([createTheOrder("deliveryAddress", [shippingCost], [costParameter], "\nthis.shippingCost = shippingCost;")]);

  // when
  const defects = findPartialRenameDefects(model);

  // then
  assert.deepEqual(defects, []);
});

const ORDER_LIMIT_FILE = `${ORDERS}/OrderLimit.java`;

const REFUNDS_FILE = `${ORDERS}/Refunds.java`;

const ORDER_LIMIT_TEXT = `class OrderLimit {
  public boolean isWithinLimit(Order order) {
    int itemCount = order.countItems();
    requireNoMoreThanAllowed(order.id(), itemCount);
    return itemCount <= LIMIT;
  }

  private static void requireNoMoreThanAllowed(OrderId orderId, int itemCount) {
    if (itemCount > LIMIT) throw new OrderLimitExceededException(orderId);
  }
}
`;

const REFUNDS_TEXT = `record Refunds(int refusedOrderCount, int returnedParcelCount) {
  public static Refunds count(OrderHistory history) {
    int refusedOrderCount = history.countOrders(OrderStatus.REFUSED);
    int returnedParcelCount = history.countOrders(OrderStatus.RETURNED);
    return new Refunds(refusedOrderCount, returnedParcelCount);
  }
}
`;

const readShopTree = textOfFileMap => {
  const repositoryRoot = createTemporaryFolder("design-partial-renames-");
  for (const [file, text] of Object.entries(textOfFileMap)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return readCurrentTree(repositoryRoot);
};

const createTheOrderLimit = ({ checkName = "isWithinLimit", checkBody, allowedParameterName = "itemCount" }) => ({
  file: ORDER_LIMIT_FILE,
  kindWord: "class",
  name: "OrderLimit",
  exposed: true,
  methods: [
    { visibility: "public", name: checkName, parameters: [{ name: "order", type: "Order" }], returns: "boolean", body: checkBody },
    { visibility: "private", name: "requireNoMoreThanAllowed", parameters: [{ name: "orderId", type: "OrderId" }, { name: allowedParameterName, type: "int" }], returns: "void", static: true, unchanged: allowedParameterName === "itemCount" },
  ],
});

const createTheRefunds = (fields, countBody) => ({
  file: REFUNDS_FILE,
  kindWord: "record",
  name: "Refunds",
  exposed: true,
  fields,
  methods: [{ visibility: "public", name: "count", parameters: [{ name: "history", type: "OrderHistory" }], returns: "Refunds", static: true, body: countBody }],
});

const KEPT_REFUND_FIELDS = [{ name: "refusedOrderCount", type: "int" }, { name: "returnedParcelCount", type: "int" }];

const RENAMED_REFUND_FIELDS = [{ name: "refusedShipmentCount", type: "int", oldName: "refusedOrderCount" }, { name: "returnedShipmentCount", type: "int", oldName: "returnedParcelCount" }];

const COUNT_BODY_WITH_RENAMED_LOCALS = "int refusedShipmentCount = history.countOrders(OrderStatus.REFUSED);\nint returnedShipmentCount = history.countOrders(OrderStatus.RETURNED);\nreturn new Refunds(refusedShipmentCount, returnedShipmentCount);";

const SHOP_TREE_TEXTS = { [ORDER_LIMIT_FILE]: ORDER_LIMIT_TEXT, [REFUNDS_FILE]: REFUNDS_TEXT };

test("should report a local renamed in the model body that fills a parameter with the old word", () => {
  // given
  const model = createTheModel([createTheOrderLimit({ checkBody: "int lineCount = order.countItems();\nrequireNoMoreThanAllowed(order.id(), lineCount);\nreturn lineCount <= LIMIT;" })]);

  // when
  const defects = findPartialRenameDefects(model, null, [], readShopTree(SHOP_TREE_TEXTS));

  // then
  assert.deepEqual(listDefectLines(defects), ["partial-rename classes[0].methods[0] true"]);
  assert.equal(defects[0].sentence, "the local lineCount of OrderLimit#isWithinLimit renames itemCount, and itemCount, the parameter of OrderLimit#requireNoMoreThanAllowed that OrderLimit#isWithinLimit fills with it, still holds item of the old name in the same module; a reader who meets 2 names for 1 value builds no model that holds both, so rename itemCount with it, or keep the old name itemCount in the local lineCount of OrderLimit#isWithinLimit, or answer in 1 line why it names another value");
});

test("should report a local renamed by an added word that fills a parameter with the old name", () => {
  // given
  const model = createTheModel([createTheOrderLimit({ checkBody: "int itemWithGiftCount = order.countItems();\nrequireNoMoreThanAllowed(order.id(), itemWithGiftCount);\nreturn itemWithGiftCount <= LIMIT;" })]);

  // when
  const defects = findPartialRenameDefects(model, null, [], readShopTree(SHOP_TREE_TEXTS));

  // then
  assert.deepEqual(listDefectLines(defects), ["partial-rename classes[0].methods[0] true"]);
  assert.match(defects[0].sentence, /^the local itemWithGiftCount of OrderLimit#isWithinLimit renames itemCount, and itemCount, the parameter of OrderLimit#requireNoMoreThanAllowed that OrderLimit#isWithinLimit fills with it, still holds item, count of the old name/);
});

test("should report a local renamed in the model body that fills a record component with the old word", () => {
  // given
  const model = createTheModel([createTheRefunds(KEPT_REFUND_FIELDS, COUNT_BODY_WITH_RENAMED_LOCALS)]);

  // when
  const defects = findPartialRenameDefects(model, null, [], readShopTree(SHOP_TREE_TEXTS));

  // then
  assert.deepEqual(listDefectLines(defects), ["partial-rename classes[0].methods[0] true", "partial-rename classes[0].methods[0] true"]);
  assert.match(defects[0].sentence, /^the local refusedShipmentCount of Refunds#count renames refusedOrderCount, and refusedOrderCount, the name in Refunds that Refunds#count fills with it, still holds order of the old name/);
  assert.match(defects[1].sentence, /^the local returnedShipmentCount of Refunds#count renames returnedParcelCount, and returnedParcelCount, the name in Refunds that Refunds#count fills with it, still holds parcel of the old name/);
});

test("should not report a local renamed with the record component it fills", () => {
  // given
  const model = createTheModel([createTheRefunds(RENAMED_REFUND_FIELDS, COUNT_BODY_WITH_RENAMED_LOCALS)]);

  // when
  const defects = findPartialRenameDefects(model, null, [], readShopTree(SHOP_TREE_TEXTS));

  // then
  assert.deepEqual(defects, []);
});

test("should not report a renamed local whose filled parameter never held the replaced word", () => {
  // given
  const model = createTheModel([createTheOrderLimit({ checkBody: "int lineCount = order.countItems();\nrequireNoMoreThanAllowed(order.id(), lineCount);\nreturn lineCount <= LIMIT;", allowedParameterName: "count" })]);
  const treeTexts = { [ORDER_LIMIT_FILE]: ORDER_LIMIT_TEXT.replace("OrderId orderId, int itemCount) {\n    if (itemCount", "OrderId orderId, int count) {\n    if (count") };

  // when
  const defects = findPartialRenameDefects(model, null, [], readShopTree(treeTexts));

  // then
  assert.deepEqual(defects, []);
});

test("should not report a local of a new method that has no body in the current tree", () => {
  // given
  const model = createTheModel([createTheOrderLimit({ checkName: "isWithinGiftLimit", checkBody: "int lineCount = order.countItems();\nrequireNoMoreThanAllowed(order.id(), lineCount);\nreturn lineCount <= LIMIT;" })]);

  // when
  const defects = findPartialRenameDefects(model, null, [], readShopTree(SHOP_TREE_TEXTS));

  // then
  assert.deepEqual(defects, []);
});

test("should not report a renamed local without the current tree", () => {
  // given
  const model = createTheModel([createTheOrderLimit({ checkBody: "int lineCount = order.countItems();\nrequireNoMoreThanAllowed(order.id(), lineCount);\nreturn lineCount <= LIMIT;" })]);

  // when
  const defects = findPartialRenameDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report a kept local that fills a parameter renamed away from its word", () => {
  // given
  const model = createTheModel([createTheOrderLimit({ checkBody: "int itemCount = order.countItems();\nrequireNoMoreThanAllowed(order.id(), itemCount);\nreturn itemCount <= LIMIT;", allowedParameterName: "lineCount" })]);

  // when
  const defects = findPartialRenameDefects(model, null, [], readShopTree(SHOP_TREE_TEXTS));

  // then
  assert.deepEqual(listDefectLines(defects), ["partial-rename classes[0].methods[1] true"]);
  assert.match(defects[0].sentence, /^the parameter lineCount of OrderLimit#requireNoMoreThanAllowed renames itemCount, and itemCount, the name that OrderLimit#isWithinLimit fills it from, still holds item of the old name/);
});

const createTheRefundPolicy = (fieldName, oldName, parameterName) => ({
  file: `${ORDERS}/RefundPolicy.java`,
  kindWord: "class",
  name: "RefundPolicy",
  exposed: true,
  fields: [{ name: fieldName, type: "boolean", oldName }],
  methods: [{ visibility: "public", name: "RefundPolicy", parameters: [{ name: parameterName, type: "boolean" }], body: `this.${fieldName} = ${parameterName};` }],
});

test("should not report a renamed field whose constructor parameter keeps only the leading question word of the old name", () => {
  // given
  const model = createTheModel([createTheRefundPolicy("canRefund", "shouldRefund", "shouldRefundOrder")]);

  // when
  const defects = findPartialRenameDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report a renamed field whose constructor parameter keeps a value word after the leading question word", () => {
  // given
  const model = createTheModel([createTheRefundPolicy("isPaid", "isSettled", "isSettled")]);

  // when
  const defects = findPartialRenameDefects(model);

  // then
  assert.deepEqual(listDefectLines(defects), ["partial-rename classes[0].fields[0] true"]);
  assert.match(defects[0].sentence, /^RefundPolicy\.isPaid renames isSettled, and isSettled, the constructor parameter it is built from, still holds settled of the old name/);
});
