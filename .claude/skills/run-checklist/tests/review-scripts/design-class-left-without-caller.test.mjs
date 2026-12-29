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
const { findClassLeftWithoutCallerDefects } = await import(path.join(scripts, "check/ClassesLeftWithoutCaller.mjs"));

const SHOP = "src/main/java/shop";

const OLD_DISCOUNT_RULE_FILE = `${SHOP}/OldDiscountRule.java`;

const DISCOUNT_POLICY_FILE = `${SHOP}/DiscountPolicy.java`;

const CART_PRICING_FILE = `${SHOP}/CartPricing.java`;

const RECEIPT_PRINTER_FILE = `${SHOP}/ReceiptPrinter.java`;

const COUPON_ENDPOINT_FILE = `${SHOP}/CouponEndpoint.java`;

const OLD_DISCOUNT_RULE_TEXT = "class OldDiscountRule {\n  Money discountOf(Cart cart) {\n    return cart.total().percent(5);\n  }\n}\n";

const CART_PRICING_TEXT = "class CartPricing {\n  private final OldDiscountRule discountRule = new OldDiscountRule();\n\n  public Money priceCart(Cart cart) {\n    return cart.total().minus(discountRule.discountOf(cart));\n  }\n}\n";

const CART_PRICING_WITH_A_KEPT_METHOD_TEXT = "class CartPricing {\n  private final OldDiscountRule discountRule = new OldDiscountRule();\n\n  public Money priceCart(Cart cart) {\n    return cart.total().minus(discountRule.discountOf(cart));\n  }\n\n  public Money previewDiscount(Cart cart) {\n    return new OldDiscountRule().discountOf(cart);\n  }\n}\n";

const RECEIPT_PRINTER_TEXT = "class ReceiptPrinter {\n  public String printDiscount(Cart cart) {\n    return new OldDiscountRule().discountOf(cart).format();\n  }\n}\n";

const COUPON_ENDPOINT_TEXT = "class CouponEndpoint {\n  public Response redeemCoupon(String code) {\n    return Response.ok();\n  }\n}\n";

const CART_PRICING_CALLING_THE_ENDPOINT_TEXT = "class CartPricing {\n  public Money priceCart(Cart cart) {\n    return cart.total().minus(new CouponEndpoint().redeemCoupon(cart.coupon()).amount());\n  }\n}\n";

const readShopTree = textOfFileMap => {
  const repositoryRoot = createTemporaryFolder("design-class-left-without-caller-");
  for (const [file, text] of Object.entries(textOfFileMap)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return readCurrentTree(repositoryRoot);
};

const PRICE_CART = { visibility: "public", name: "priceCart", parameters: [{ name: "cart", type: "Cart" }], returns: "Money", calls: ["DiscountPolicy#getDiscount"], body: "return cart.total().minus(discountPolicy.getDiscount(cart));" };

const DISCOUNT_POLICY = { file: DISCOUNT_POLICY_FILE, kindWord: "class", name: "DiscountPolicy", zone: "domain", does: "computes",
  methods: [{ visibility: "public", name: "getDiscount", parameters: [{ name: "cart", type: "Cart" }], returns: "Money", body: "return cart.total().percent(5);" }] };

const createCartPricing = methods => ({ file: CART_PRICING_FILE, kindWord: "class", name: "CartPricing", zone: "domain", does: "coordinates", fields: [{ visibility: "private", name: "discountPolicy", type: "DiscountPolicy" }], methods });

// A shop whose discount rule moves from OldDiscountRule into a new DiscountPolicy, and whose cart pricing, the only caller of the old rule, now calls the new one.
const createShopModel = ({ extraInnerAbstractions = [], extraClasses = [], cartPricingMethods = [PRICE_CART], entries = [] } = {}) => createDesignModel({
  version: 1,
  folders: [{ path: SHOP, kind: "modified", innerAbstractions: [
    { name: "DiscountPolicy.java", kind: "created" },
    { name: "CartPricing.java", kind: "modified" },
    ...extraInnerAbstractions,
  ] }],
  classes: [DISCOUNT_POLICY, createCartPricing(cartPricingMethods), ...extraClasses],
  decisions: { entries },
});

const listSentences = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`);

test("should report a recheck case when the model changes the only caller of an old class away from it and does not remove the class", () => {
  // given
  const tree = readShopTree({ [OLD_DISCOUNT_RULE_FILE]: OLD_DISCOUNT_RULE_TEXT, [CART_PRICING_FILE]: CART_PRICING_TEXT });

  // when
  const defects = findClassLeftWithoutCallerDefects(createShopModel(), tree);

  // then
  assert.deepEqual(listSentences(defects), [`class-left-without-caller true ${OLD_DISCOUNT_RULE_FILE} OldDiscountRule in ${OLD_DISCOUNT_RULE_FILE} is named only by ${CART_PRICING_FILE}, which the change writes or removes, and after the change no class of the model and no unchanged file names it; mark ${OLD_DISCOUNT_RULE_FILE} removed, or answer the case under scriptCases with why the class stays, such as a public API of a library or an entry the framework calls`]);
});

test("should report nothing when the model marks the old class removed", () => {
  // given
  const tree = readShopTree({ [OLD_DISCOUNT_RULE_FILE]: OLD_DISCOUNT_RULE_TEXT, [CART_PRICING_FILE]: CART_PRICING_TEXT });
  const model = createShopModel({ extraInnerAbstractions: [{ name: "OldDiscountRule.java", kind: "removed" }] });

  // when
  const defects = findClassLeftWithoutCallerDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when a file the change does not write still names the old class", () => {
  // given
  const tree = readShopTree({ [OLD_DISCOUNT_RULE_FILE]: OLD_DISCOUNT_RULE_TEXT, [CART_PRICING_FILE]: CART_PRICING_TEXT, [RECEIPT_PRINTER_FILE]: RECEIPT_PRINTER_TEXT });

  // when
  const defects = findClassLeftWithoutCallerDefects(createShopModel(), tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the changed caller keeps an unchanged method whose current body names the old class", () => {
  // given
  const tree = readShopTree({ [OLD_DISCOUNT_RULE_FILE]: OLD_DISCOUNT_RULE_TEXT, [CART_PRICING_FILE]: CART_PRICING_WITH_A_KEPT_METHOD_TEXT });
  const previewDiscount = { visibility: "public", name: "previewDiscount", unchanged: true, parameters: [{ name: "cart", type: "Cart" }], returns: "Money" };

  // when
  const defects = findClassLeftWithoutCallerDefects(createShopModel({ cartPricingMethods: [PRICE_CART, previewDiscount] }), tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing on a class whose method is an entry the framework calls", () => {
  // given
  const tree = readShopTree({ [COUPON_ENDPOINT_FILE]: COUPON_ENDPOINT_TEXT, [CART_PRICING_FILE]: CART_PRICING_CALLING_THE_ENDPOINT_TEXT });
  const couponEndpoint = { file: COUPON_ENDPOINT_FILE, kindWord: "class", name: "CouponEndpoint", zone: "in",
    methods: [{ visibility: "public", name: "redeemCoupon", unchanged: true, parameters: [{ name: "code", type: "String" }], returns: "Response" }] };
  const model = createShopModel({
    extraInnerAbstractions: [{ name: "CouponEndpoint.java", kind: "unchanged" }],
    extraClasses: [couponEndpoint],
    entries: [{ entry: "CouponEndpoint#redeemCoupon", changed: false, reads: ["code"], validates: [] }],
  });

  // when
  const defects = findClassLeftWithoutCallerDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report the same framework class when no entry names it", () => {
  // given
  const tree = readShopTree({ [COUPON_ENDPOINT_FILE]: COUPON_ENDPOINT_TEXT, [CART_PRICING_FILE]: CART_PRICING_CALLING_THE_ENDPOINT_TEXT });
  const couponEndpoint = { file: COUPON_ENDPOINT_FILE, kindWord: "class", name: "CouponEndpoint", zone: "in",
    methods: [{ visibility: "public", name: "redeemCoupon", unchanged: true, parameters: [{ name: "code", type: "String" }], returns: "Response" }] };
  const model = createShopModel({ extraInnerAbstractions: [{ name: "CouponEndpoint.java", kind: "unchanged" }], extraClasses: [couponEndpoint] });

  // when
  const defects = findClassLeftWithoutCallerDefects(model, tree);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.path}`), ["class-left-without-caller classes[2]"]);
});

test("should report nothing on an old class of a test folder", () => {
  // given
  const testFile = "src/test/java/shop/OldDiscountRule.java";
  const tree = readShopTree({ [testFile]: OLD_DISCOUNT_RULE_TEXT, [CART_PRICING_FILE]: CART_PRICING_TEXT });

  // when
  const defects = findClassLeftWithoutCallerDefects(createShopModel(), tree);

  // then
  assert.deepEqual(defects, []);
});
