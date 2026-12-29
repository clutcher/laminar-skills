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

const SHOP = "src/main/java/shop";

const PRICE_RULES_FILE = `${SHOP}/PriceRules.java`;

const OLD_COUPONS_FILE = `${SHOP}/OldCoupons.java`;

const SHIPPING_TABLE_FILE = `${SHOP}/ShippingTable.java`;

const SHIPPING_RATES_FILE = `${SHOP}/ShippingRates.java`;

const DISCOUNT_POLICY_FILE = `${SHOP}/DiscountPolicy.java`;

const CART_PRICING_FILE = `${SHOP}/CartPricing.java`;

const ORDER_DESK_FILE = `${SHOP}/OrderDesk.java`;

const RECEIPT_PRINTER_FILE = `${SHOP}/ReceiptPrinter.java`;

const LAST_CALLER_GROUP = 2;

const SUCCESSOR_GROUP = 3;

const LAST_GROUP = 4;

const CURRENT_FILES = {
  [PRICE_RULES_FILE]: "class PriceRules {\n  static Money discountOf(Cart cart) {\n    return cart.total().percent(5);\n  }\n}\n",
  [OLD_COUPONS_FILE]: "class OldCoupons {\n  static boolean isExpired(Coupon coupon) {\n    return coupon.endsBefore(today());\n  }\n}\n",
  [SHIPPING_TABLE_FILE]: "class ShippingTable {\n  static Money rateOf(Shipment shipment) {\n    return shipment.weight().times(RATE);\n  }\n}\n",
  [CART_PRICING_FILE]: "class CartPricing {\n  public Money priceCart(Cart cart) {\n    return cart.total().minus(PriceRules.discountOf(cart)).plus(ShippingTable.rateOf(cart.shipment()));\n  }\n}\n",
  [ORDER_DESK_FILE]: "class OrderDesk {\n  public void placeOrder(Cart cart) {\n    orders.save(cart);\n  }\n}\n",
  [RECEIPT_PRINTER_FILE]: "class ReceiptPrinter {\n  public String printReceipt(Order order) {\n    return order.describe();\n  }\n}\n",
};

const readShopTree = () => {
  const repositoryRoot = createTemporaryFolder("design-removal-with-last-caller-");
  for (const [file, text] of Object.entries(CURRENT_FILES)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return readCurrentTree(repositoryRoot);
};

const createModifiedClass = (file, name, group, method) => ({ file, kindWord: "class", name, zone: "domain", does: "coordinates", group, methods: [method] });

// A shop whose discount rule moves out of PriceRules: group 1 creates its new owner, group 2 changes the cart pricing that still names PriceRules, group 3 moves the shipping table into ShippingRates, and group 4 changes the receipt printer; OldCoupons has no caller.
const createShopModel = () => createDesignModel({
  version: 1,
  folders: [{ path: SHOP, kind: "modified", innerAbstractions: [
    { name: "PriceRules.java", kind: "removed" },
    { name: "OldCoupons.java", kind: "removed" },
    { name: "ShippingTable.java", kind: "removed" },
    { name: "ShippingRates.java", kind: "created", oldPath: SHIPPING_TABLE_FILE },
    { name: "DiscountPolicy.java", kind: "created" },
    { name: "CartPricing.java", kind: "modified" },
    { name: "OrderDesk.java", kind: "modified" },
    { name: "ReceiptPrinter.java", kind: "modified" },
  ] }],
  classes: [
    { file: DISCOUNT_POLICY_FILE, kindWord: "class", name: "DiscountPolicy", zone: "domain", does: "computes", group: 1,
      methods: [{ visibility: "public", name: "getDiscount", parameters: [{ name: "cart", type: "Cart" }], returns: "Money", body: "return cart.total().percent(5);" }] },
    createModifiedClass(CART_PRICING_FILE, "CartPricing", LAST_CALLER_GROUP,
      { visibility: "public", name: "priceCart", parameters: [{ name: "cart", type: "Cart" }], returns: "Money", calls: ["DiscountPolicy#getDiscount"], body: "return cart.total().minus(discountPolicy.getDiscount(cart)).plus(ShippingTable.rateOf(cart.shipment()));" }),
    { file: SHIPPING_RATES_FILE, kindWord: "class", name: "ShippingRates", zone: "domain", does: "computes", group: SUCCESSOR_GROUP,
      methods: [{ visibility: "public", name: "getRate", parameters: [{ name: "shipment", type: "Shipment" }], returns: "Money", body: "return shipment.weight().times(RATE);" }] },
    createModifiedClass(ORDER_DESK_FILE, "OrderDesk", SUCCESSOR_GROUP,
      { visibility: "public", name: "placeOrder", parameters: [{ name: "cart", type: "Cart" }], returns: "void", body: "orders.save(cart);\nlog.info(\"placed\");" }),
    createModifiedClass(RECEIPT_PRINTER_FILE, "ReceiptPrinter", LAST_GROUP,
      { visibility: "public", name: "printReceipt", parameters: [{ name: "order", type: "Order" }], returns: "String", body: "return order.describe().trim();" }),
  ],
  decisions: {},
});

const findGroupOfTheFileRemoval = (steps, removedFile) => steps.find(step => step.stage === "removals" && step.says.startsWith(`removes the file ${removedFile}`)).group;

test("should remove an old file in the group of its last caller when the model holds no class of it and nothing replaces it", () => {
  // given
  const model = createShopModel();

  // when
  const steps = listMigrationSteps(model, readShopTree());

  // then
  assert.equal(findGroupOfTheFileRemoval(steps, PRICE_RULES_FILE), LAST_CALLER_GROUP);
});

test("should remove an old file in the last group when no class of the model names it", () => {
  // given
  const model = createShopModel();

  // when
  const steps = listMigrationSteps(model, readShopTree());

  // then
  assert.equal(findGroupOfTheFileRemoval(steps, OLD_COUPONS_FILE), LAST_GROUP);
});

test("should remove an old file in the group of the class created from it when an earlier class still names it", () => {
  // given
  const model = createShopModel();

  // when
  const steps = listMigrationSteps(model, readShopTree());

  // then
  assert.equal(findGroupOfTheFileRemoval(steps, SHIPPING_TABLE_FILE), SUCCESSOR_GROUP);
});

test("should remove an old file in the last group when no current tree is read", () => {
  // given
  const model = createShopModel();

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.equal(findGroupOfTheFileRemoval(steps, PRICE_RULES_FILE), LAST_GROUP);
});
