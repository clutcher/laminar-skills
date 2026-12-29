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
const { listMigrationSteps } = await import(path.join(scripts, "migration/MigrationSteps.mjs"));
const { findGroupOrderDefects } = await import(path.join(scripts, "migration/GroupOrder.mjs"));

const SHOP = "src/main/java/shop";

const CART_FILE = `${SHOP}/Cart.java`;

const PRICING_FILE = `${SHOP}/Pricing.java`;

const CHECKOUT_FILE = `${SHOP}/Checkout.java`;

const GATEWAY_FILE = `${SHOP}/PaymentGateway.java`;

const CARD_GATEWAY_FILE = `${SHOP}/PaymentGatewayUsingCards.java`;

const ORDER_DESK_FILE = `${SHOP}/OrderDesk.java`;

const EARLY_GROUP = 1;

const LATE_GROUP = 2;

const CURRENT_FILES = {
  [CART_FILE]: "class Cart {\n  public int getTotal() {\n    return 0;\n  }\n}\n",
  [PRICING_FILE]: "class Pricing {\n  public int getDiscount(String code) {\n    return 0;\n  }\n}\n",
  [CHECKOUT_FILE]: "class Checkout {\n  public Checkout() {\n  }\n}\n",
};

const readShopTree = () => {
  const repositoryRoot = createTemporaryFolder("design-group-order-members-");
  for (const [file, text] of Object.entries(CURRENT_FILES)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return readCurrentTree(repositoryRoot);
};

const createMethod = (name, calls = []) => ({ visibility: "public", name, parameters: [{ name: "code", type: "String" }], returns: "int", body: "return 0;", calls });

const createModel = (folderInnerAbstractions, classes) => createDesignModel({
  version: 1,
  folders: [{ path: SHOP, kind: "modified", innerAbstractions: folderInnerAbstractions }],
  classes,
  decisions: {},
});

// A cart in 1 group that calls a pricing method in another group, where the pricing method is the given one.
const createPricingModel = ({ cartGroup, pricingGroup, discountMethodName }) => createModel(
  [{ name: "Cart.java", kind: "modified" }, { name: "Pricing.java", kind: "modified" }],
  [
    { file: CART_FILE, kindWord: "class", name: "Cart", zone: "domain", does: "coordinates", group: cartGroup, methods: [createMethod("getTotal", [`Pricing#${discountMethodName}`])] },
    { file: PRICING_FILE, kindWord: "class", name: "Pricing", zone: "domain", does: "computes", group: pricingGroup, methods: [createMethod(discountMethodName)] },
  ],
);

const listGroupOrderCodes = (model, currentTree) => findGroupOrderDefects(model, listMigrationSteps(model, currentTree), currentTree).map(defect => defect.code);

test("should report a call of a new member of a modified class that a later group writes", () => {
  // given
  const currentTree = readShopTree();
  const model = createPricingModel({ cartGroup: EARLY_GROUP, pricingGroup: LATE_GROUP, discountMethodName: "getDiscountFor" });

  // when
  const defects = findGroupOrderDefects(model, listMigrationSteps(model, currentTree), currentTree);

  // then
  assert.equal(defects.length, 1);
  assert.equal(defects[0].code, "group-order-broken");
  assert.match(defects[0].sentence, /^step \d+ of migration group 1 writes Cart#getTotal, which calls Pricing#getDiscountFor, and step \d+ writes Pricing#getDiscountFor in the later group 2; move Cart into group 2 or later, or move Pricing into group 1 or earlier$/);
});

test("should report a call of a method that a later group renames", () => {
  // given
  const currentTree = readShopTree();
  const model = createPricingModel({ cartGroup: EARLY_GROUP, pricingGroup: LATE_GROUP, discountMethodName: "getDiscount" });
  model.classes[1].methods[0].oldName = "getRebate";

  // when
  const codes = listGroupOrderCodes(model, currentTree);

  // then
  assert.deepEqual(codes, ["group-order-broken"]);
});

test("should not report a call of a member that the tree holds when a later group writes the class", () => {
  // given
  const currentTree = readShopTree();
  const model = createPricingModel({ cartGroup: EARLY_GROUP, pricingGroup: LATE_GROUP, discountMethodName: "getDiscount" });

  // when
  const codes = listGroupOrderCodes(model, currentTree);

  // then
  assert.deepEqual(codes, []);
});

test("should not report a call of a new member when the callee is written in an earlier group", () => {
  // given
  const currentTree = readShopTree();
  const model = createPricingModel({ cartGroup: LATE_GROUP, pricingGroup: EARLY_GROUP, discountMethodName: "getDiscountFor" });

  // when
  const codes = listGroupOrderCodes(model, currentTree);

  // then
  assert.deepEqual(codes, []);
});

test("should not report a call of a new member without a tree, since no member is known to be new", () => {
  // given
  const model = createPricingModel({ cartGroup: EARLY_GROUP, pricingGroup: LATE_GROUP, discountMethodName: "getDiscountFor" });

  // when
  const codes = listGroupOrderCodes(model, null);

  // then
  assert.deepEqual(codes, []);
});

const createConstructor = parameterType => ({ visibility: "public", name: "Checkout", parameters: [{ name: "paymentGateway", type: parameterType }], returns: "Checkout", body: "this.paymentGateway = paymentGateway;" });

// A checkout that takes a payment gateway, a created interface whose only implementation stands in the given group.
const createCheckoutModel = ({ checkoutKind, checkoutGroup, implementationGroup, orderDeskCalls = [] }) => createModel(
  [
    { name: "Checkout.java", kind: checkoutKind },
    { name: "PaymentGateway.java", kind: "created" },
    { name: "PaymentGatewayUsingCards.java", kind: "created" },
    { name: "OrderDesk.java", kind: "created" },
  ],
  [
    { file: CHECKOUT_FILE, kindWord: "class", name: "Checkout", zone: "domain", does: "coordinates", group: checkoutGroup, methods: [createConstructor("PaymentGateway")] },
    { file: GATEWAY_FILE, kindWord: "interface", name: "PaymentGateway", zone: "domain", does: "coordinates", group: EARLY_GROUP, methods: [createMethod("charge")] },
    { file: CARD_GATEWAY_FILE, kindWord: "class", name: "PaymentGatewayUsingCards", zone: "out", does: "translates", implements: ["PaymentGateway"], group: implementationGroup, methods: [createMethod("charge")] },
    { file: ORDER_DESK_FILE, kindWord: "class", name: "OrderDesk", zone: "domain", does: "coordinates", group: EARLY_GROUP, methods: [createMethod("placeOrder", orderDeskCalls)] },
  ],
);

test("should report a modified class that takes an interface whose only implementation comes in a later group", () => {
  // given
  const model = createCheckoutModel({ checkoutKind: "modified", checkoutGroup: EARLY_GROUP, implementationGroup: LATE_GROUP });

  // when
  const defects = findGroupOrderDefects(model, listMigrationSteps(model, null), null);

  // then
  assert.equal(defects.length, 1);
  assert.equal(defects[0].code, "group-order-implementation-later");
  assert.match(defects[0].sentence, /^step \d+ of migration group 1 gives Checkout a PaymentGateway, and its only implementation PaymentGatewayUsingCards comes in the later group 2 \(step \d+\); move Checkout into group 2 or later, or move PaymentGatewayUsingCards into group 1 or earlier$/);
});

test("should not report a class that takes an interface whose implementation is written in the same group", () => {
  // given
  const model = createCheckoutModel({ checkoutKind: "modified", checkoutGroup: LATE_GROUP, implementationGroup: LATE_GROUP });

  // when
  const codes = listGroupOrderCodes(model, null);

  // then
  assert.deepEqual(codes, []);
});

test("should not report a created class that takes such an interface when nothing builds it by its group", () => {
  // given
  const model = createCheckoutModel({ checkoutKind: "created", checkoutGroup: EARLY_GROUP, implementationGroup: LATE_GROUP });

  // when
  const codes = listGroupOrderCodes(model, null);

  // then
  assert.deepEqual(codes, []);
});

test("should report a created class that takes such an interface when a method of the same group builds it", () => {
  // given
  const model = createCheckoutModel({ checkoutKind: "created", checkoutGroup: EARLY_GROUP, implementationGroup: LATE_GROUP, orderDeskCalls: ["Checkout#Checkout"] });

  // when
  const codes = listGroupOrderCodes(model, null);

  // then
  assert.deepEqual(codes, ["group-order-implementation-later"]);
});
