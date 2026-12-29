import test from "node:test";
import assert from "node:assert/strict";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";
import { planTheReviewOfAChange, planTheReviewOfAPatch } from "./review-of-a-change-fixture.mjs";
import { readSliceSection } from "./slices-of-the-judges.mjs";

test.after(removeScratchRepositories);

const ORDER_RULES_JAVA = "shop/src/main/java/com/example/shop/order/OrderRules.java";
const ORDER_EXPIRY_JAVA = "shop/src/main/java/com/example/shop/order/OrderExpiry.java";
const VARIABLE_JUDGE = "judge-simplicity-variable";

const orderRulesJava = ({ expirationDays = "30", extraFields = [], extraRules = [] } = {}) => [
  "package com.example.shop.order;",
  "",
  "public class OrderRules {",
  `    public static final int ORDER_EXPIRATION_DAYS = ${expirationDays};`,
  "",
  "    private final OrderLifecycle orderLifecycle;",
  ...extraFields,
  "",
  "    public OrderRules(OrderLifecycle orderLifecycle) {",
  "        this.orderLifecycle = orderLifecycle;",
  "    }",
  "",
  "    public void expireStaleOrder(Order order, long daysSinceOrder) {",
  "        if (daysSinceOrder > ORDER_EXPIRATION_DAYS) {",
  "            orderLifecycle.expire(order);",
  "        }",
  "    }",
  ...extraRules,
  "}",
];

const orderExpiryJava = [
  "package com.example.shop.order;",
  "",
  "public class OrderExpiry {",
  "    public boolean isStale(long daysSinceOrder) {",
  "        return daysSinceOrder > OrderRules.ORDER_EXPIRATION_DAYS;",
  "    }",
  "}",
];

const remindRule = [
  "",
  "    public boolean remindsBeforeExpiry(long daysSinceOrder) {",
  "        return daysSinceOrder == ORDER_EXPIRATION_DAYS - 1;",
  "    }",
];

const warningRules = count => Array.from({ length: count }, (_, rule) => [
  "",
  `    public boolean warnsOnDay${rule}(long daysSinceOrder) {`,
  `        return daysSinceOrder == ORDER_EXPIRATION_DAYS - ${rule + 2};`,
  "    }",
]).flat();

const reviewedPatch = (base, change) => planTheReviewOfAPatch(scratchChange(base, change).diff);

const sliceSectionOf = (review, shownName, sectionName) => readSliceSection(review.findJudgeCall(VARIABLE_JUDGE, shownName).text, sectionName);

test("should give the variable judge the lines that use a constant over a literal", () => {
  // given
  const base = { "README.md": ["# shop"] };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava() };

  // when
  const reviewed = reviewedPatch(base, change);

  // then
  assert.deepEqual(sliceSectionOf(reviewed, "OrderRules#ORDER_EXPIRATION_DAYS", "references"), [
    `${ORDER_RULES_JAVA}:13: if (daysSinceOrder > ORDER_EXPIRATION_DAYS) {`,
  ]);
});

const graceRule = [
  "",
  "    public boolean isInGrace(long daysSinceOrder) {",
  "        return daysSinceOrder <= ORDER_EXPIRATION_DAYS + GRACE_DAYS;",
  "    }",
];

test("should give 1 item of a class the line that declares each field and the uses of its constants only", () => {
  // given
  const base = { "README.md": ["# shop"] };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava({ extraFields: ["    private final int reminderDaysBeforeExpiry;"] }) };

  // when
  const reviewed = reviewedPatch(base, change);

  // then
  const fields = "OrderRules#ORDER_EXPIRATION_DAYS, reminderDaysBeforeExpiry";
  assert.deepEqual(sliceSectionOf(reviewed, fields, "ownLines"), [
    "4:     public static final int ORDER_EXPIRATION_DAYS = 30;",
    "7:     private final int reminderDaysBeforeExpiry;",
  ]);
  assert.deepEqual(sliceSectionOf(reviewed, fields, "references"), [
    `${ORDER_RULES_JAVA}:14: if (daysSinceOrder > ORDER_EXPIRATION_DAYS) {`,
  ]);
});

test("should make no item of a field named for its own type", () => {
  // given
  const base = { "README.md": ["# shop"] };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava() };

  // when
  const reviewed = reviewedPatch(base, change);

  // then
  const shownNames = reviewed.listJudgeCalls(VARIABLE_JUDGE).map(({ shownName }) => shownName);
  assert.ok(!shownNames.some(displayName => displayName.includes("orderLifecycle")), shownNames.join("\n"));
  assert.ok(shownNames.includes("OrderRules#ORDER_EXPIRATION_DAYS"), shownNames.join("\n"));
});

test("should take the uses of the constants of 1 item in turn so a constant used once keeps its line", () => {
  // given
  const base = { "README.md": ["# shop"] };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava({ extraFields: ["    private static final int GRACE_DAYS = 2;"], extraRules: [...warningRules(20), ...graceRule] }) };

  // when
  const reviewed = reviewedPatch(base, change);

  // then
  const uses = sliceSectionOf(reviewed, "OrderRules#ORDER_EXPIRATION_DAYS, GRACE_DAYS", "references");
  assert.equal(uses.length, 12);
  assert.ok(uses.some(use => use.includes("ORDER_EXPIRATION_DAYS + GRACE_DAYS")), uses.join("\n"));
});

test("should list the uses the change makes before the uses it left alone when the repository is read", () => {
  // given
  const base = { [ORDER_RULES_JAVA]: orderRulesJava(), [ORDER_EXPIRY_JAVA]: orderExpiryJava };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava({ expirationDays: "45", extraRules: remindRule }) };

  // when
  const reviewed = planTheReviewOfAChange(base, change);

  // then
  assert.deepEqual(sliceSectionOf(reviewed, "OrderRules#ORDER_EXPIRATION_DAYS", "references"), [
    `${ORDER_RULES_JAVA}:19: return daysSinceOrder == ORDER_EXPIRATION_DAYS - 1;`,
    `${ORDER_RULES_JAVA}:13: if (daysSinceOrder > ORDER_EXPIRATION_DAYS) {`,
    `${ORDER_EXPIRY_JAVA}:5: return daysSinceOrder > OrderRules.ORDER_EXPIRATION_DAYS;`,
  ]);
});

test("should give the variable judge at most 12 lines that use a constant", () => {
  // given
  const base = { "README.md": ["# shop"] };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava({ extraRules: warningRules(20) }) };

  // when
  const reviewed = reviewedPatch(base, change);

  // then
  assert.equal(sliceSectionOf(reviewed, "OrderRules#ORDER_EXPIRATION_DAYS", "references").length, 12);
});
