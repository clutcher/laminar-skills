import test from "node:test";
import assert from "node:assert/strict";
import { extractedChange, extractedPatch, removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const PRICING = "shop/src/main/java/com/example/shop/pricing";
const LOYALTY_DISCOUNT_JAVA = `${PRICING}/LoyaltyDiscount.java`;
const DISCOUNT_JAVA = `${PRICING}/Discount.java`;
const DISCOUNT_TYPE_JAVA = `${PRICING}/DiscountType.java`;

const loyaltyDiscount = [
  "package com.example.shop.pricing;",
  "",
  "class LoyaltyDiscount {",
  "    double apply(double price) {",
  "        return price * 0.9;",
  "    }",
  "",
  "    double applyToBasket(double basketTotal, int loyaltyYears) {",
  "        double rate = 0.9;",
  "        if (loyaltyYears > 5) {",
  "            rate = 0.85;",
  "        }",
  "        double discounted = basketTotal * rate;",
  "        return Math.max(discounted, 0);",
  "    }",
  "}",
];

const discountWithASelector = [
  "package com.example.shop.pricing;",
  "",
  "class Discount {",
  "    double apply(double price, DiscountType type) {",
  "        return price * 0.9;",
  "    }",
  "",
  "    double applyToBasket(double basketTotal, int loyaltyYears) {",
  "        double rate = 0.9;",
  "        if (loyaltyYears > 5) {",
  "            rate = 0.85;",
  "        }",
  "        double discounted = basketTotal * rate;",
  "        return Math.max(discounted, 0);",
  "    }",
  "}",
];

const discountType = ["package com.example.shop.pricing;", "", "enum DiscountType { LOYALTY, BULK }"];

const theMerge = [
  { [LOYALTY_DISCOUNT_JAVA]: loyaltyDiscount },
  { [LOYALTY_DISCOUNT_JAVA]: null, [DISCOUNT_JAVA]: discountWithASelector, [DISCOUNT_TYPE_JAVA]: discountType },
];

const theRename = [
  { [LOYALTY_DISCOUNT_JAVA]: loyaltyDiscount },
  { [LOYALTY_DISCOUNT_JAVA]: null, [DISCOUNT_JAVA]: loyaltyDiscount.map(line => line.replace("LoyaltyDiscount", "Discount")) },
];

const classOwnLinesOf = (tree, className) => {
  const discount = tree.listEveryAbstraction().find(abstraction => abstraction.scale === "CLASS" && abstraction.name === className);
  return discount.slice.sections.find(section => section.section === "ownLines").lines;
};

test("should show the whole body of a short method in the slice of a class the change renamed and gave a wider method", () => {
  // given
  const tree = extractedChange(...theMerge);

  // when
  const shown = classOwnLinesOf(tree, "Discount");

  // then
  assert.deepEqual(shown.slice(0, 4), [
    "3: class Discount {",
    "4:     double apply(double price, DiscountType type) {",
    "5:         return price * 0.9;",
    "6:     }",
  ]);
});

test("should show the whole body of a long method in the slice of a class the change only renamed", () => {
  // given
  const tree = extractedChange(...theRename);

  // when
  const shown = classOwnLinesOf(tree, "Discount");

  // then
  assert.ok(shown.includes("8:     double applyToBasket(double basketTotal, int loyaltyYears) {"), shown.join("\n"));
  assert.ok(shown.includes("14:         return Math.max(discounted, 0);"), shown.join("\n"));
});

test("should show the whole body of a short method of a class the change only renamed when the review reads a patch", () => {
  // given
  const tree = extractedPatch(...theRename);

  // when
  const shown = classOwnLinesOf(tree, "Discount");

  // then
  assert.ok(shown.includes("5:         return price * 0.9;"), shown.join("\n"));
});
