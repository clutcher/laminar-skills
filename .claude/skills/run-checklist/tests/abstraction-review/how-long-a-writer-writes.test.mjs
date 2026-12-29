import test from "node:test";
import assert from "node:assert/strict";
import { createRelationOfTheShop, createShopOfTheWriters, decideOnTheOrders, ORDERS_ID } from "./dataRunFixture.mjs";

const OLD_SHOP = Object.freeze({ id: "design:/old-shop", name: "Old shop" });

const ORDER_SERVICE = Object.freeze({ id: "design:/order-service", name: "Order service" });

const BOTH_CHANGE_IT = Object.freeze(["itself", "itself"]);

const createShopThatMoves = (relations = []) => createShopOfTheWriters([OLD_SHOP, ORDER_SERVICE], [
  createRelationOfTheShop(OLD_SHOP.id, "writes", ORDERS_ID, "the old shop writes orders", "Today"),
  createRelationOfTheShop(ORDER_SERVICE.id, "writes", ORDERS_ID, "the order service writes orders", "After the move"),
  ...relations,
]);

const OWNERSHIP = createRelationOfTheShop(ORDER_SERVICE.id, "owns", ORDERS_ID, "the order service owns orders", "After the move");

for (const howLong of ["ends", "once", "option"]) {
  test(`should pass when 1 of 2 writers "${howLong}"`, () => {
    // when
    const { decision } = decideOnTheOrders(createShopThatMoves(), { changes: BOTH_CHANGE_IT, lasts: [howLong, "stays"] });

    // then
    assert.equal(decision, undefined);
  });

  test(`should pass when the writer beside the owner "${howLong}"`, () => {
    // when
    const { decision } = decideOnTheOrders(createShopThatMoves([OWNERSHIP]), { changes: BOTH_CHANGE_IT, lasts: [howLong, "stays"] });

    // then
    assert.equal(decision, undefined);
  });
}

test("should ask nothing of the writer when the text does not say how a writer that ends makes the change", () => {
  // when
  const { decision } = decideOnTheOrders(createShopThatMoves(), { changes: ["not said", "itself"], lasts: ["ends", "stays"] });

  // then
  assert.equal(decision, undefined);
});

test("should count a writer that ends as 1 that stays when no words of the text say so", () => {
  // when
  const { decision } = decideOnTheOrders(createShopThatMoves(), { changes: BOTH_CHANGE_IT, lasts: ["ends", "stays"], wordsOnTheTime: "" });

  // then
  assert.equal(decision.why, "Old shop and Order service each change orders on their own. No 1 abstraction owns the change.");
});

test("should find 2 owners when both writers stay", () => {
  // when
  const { decision } = decideOnTheOrders(createShopThatMoves(), { changes: BOTH_CHANGE_IT, lasts: ["stays", "stays"] });

  // then
  assert.equal(decision.why, "Old shop and Order service each change orders on their own. No 1 abstraction owns the change.");
});

test("should find the change beside the owner when the other writer stays", () => {
  // when
  const { decision } = decideOnTheOrders(createShopThatMoves([OWNERSHIP]), { changes: BOTH_CHANGE_IT, lasts: ["stays", "stays"] });

  // then
  assert.equal(decision.why, "Order service owns orders, and Old shop changes it too.");
});

test("should find 2 owners when the text does not say how long 1 of 2 writers writes", () => {
  // when
  const { decision } = decideOnTheOrders(createShopThatMoves(), { changes: BOTH_CHANGE_IT, lasts: ["not said", "stays"] });

  // then
  assert.equal(decision.why, "Old shop and Order service each change orders on their own. No 1 abstraction owns the change.");
});

test("should find the change beside the owner when the text does not say how long the other writer writes", () => {
  // when
  const { decision } = decideOnTheOrders(createShopThatMoves([OWNERSHIP]), { changes: BOTH_CHANGE_IT, lasts: ["not said", "stays"] });

  // then
  assert.equal(decision.why, "Order service owns orders, and Old shop changes it too.");
});

const QUESTION_ON_THE_OLD_SHOP = "The text shows Old shop only under a heading such as today or an option. Does the change of orders there go on when the plan is done, and which 1 abstraction then owns it?";

for (const [condition, relations] of [["2 writers have no owner", []], ["the other writer owns the data", [OWNERSHIP]]]) {
  test(`should ask whether a writer goes on when only its heading speaks of its time and ${condition}`, () => {
    // when
    const { decision } = decideOnTheOrders(createShopThatMoves(relations), { changes: BOTH_CHANGE_IT, lasts: ["not said", "stays"], wordsOnTheTime: "Today" });

    // then
    assert.equal(decision.consider, QUESTION_ON_THE_OLD_SHOP);
  });
}

test("should keep the finding on 2 writers that stay when a third one stands only under a heading of today", () => {
  // given
  const till = { id: "design:/till", name: "Till" };
  const file = createShopOfTheWriters([OLD_SHOP, ORDER_SERVICE, till], [
    createRelationOfTheShop(OLD_SHOP.id, "writes", ORDERS_ID, "the old shop writes orders", "Today"),
    createRelationOfTheShop(ORDER_SERVICE.id, "writes", ORDERS_ID, "the order service writes orders", "After the move"),
    createRelationOfTheShop(till.id, "writes", ORDERS_ID, "the till writes orders", "After the move"),
  ]);

  // when
  const { decision } = decideOnTheOrders(file, { changes: ["itself", "itself", "itself"], lasts: ["not said", "stays", "stays"], wordsOnTheTime: "Today" });

  // then
  assert.equal(decision.why, "Order service and Till each change orders on their own. No 1 abstraction owns the change.");
});

test("should pass when a writer whose time is not said asks the owner", () => {
  // when
  const { decision } = decideOnTheOrders(createShopThatMoves([OWNERSHIP]), { changes: ["asks the owner", "itself"], lasts: ["not said", "stays"] });

  // then
  assert.equal(decision, undefined);
});

test("should name only the writers of the data that is changed twice when another writer writes other data", () => {
  // given
  const lister = { id: "design:/lister", name: "Lister" };
  const file = createShopOfTheWriters([OLD_SHOP, ORDER_SERVICE, lister], [OLD_SHOP, ORDER_SERVICE, lister].map(({ id }) => createRelationOfTheShop(id, "writes", ORDERS_ID, "writes orders", "Today")));

  // when
  const { decision } = decideOnTheOrders(file, { changes: ["itself", "itself", "itself"], lasts: ["not said", "stays", "not said"], shared: [{ data: "orders", writers: [1, 2] }] });

  // then
  assert.equal(decision.why, "Old shop and Order service each change orders on their own. No 1 abstraction owns the change.");
});

test("should show each write with its heading only to the question on the time", () => {
  // when
  const { messageByQuestionIdMap } = decideOnTheOrders(createShopThatMoves(), { changes: BOTH_CHANGE_IT, lasts: ["stays", "stays"] });

  // then
  assert.ok(messageByQuestionIdMap.get("IM10").includes("Writers:\n1. Old shop | stated as: under Today: the old shop writes orders | said of it: a part of the shop\n2. Order service | stated as: under After the move: the order service writes orders"));
  assert.ok(messageByQuestionIdMap.get("IM9").includes("1. Old shop | stated as: the old shop writes orders\n"));
});

for (const heading of ["Option B: robots", "Today (until 18:00)"]) {
  test(`should ask whether a writer goes on when its heading is "${heading}"`, () => {
    // given
    const file = createShopOfTheWriters([OLD_SHOP, ORDER_SERVICE], [
      createRelationOfTheShop(OLD_SHOP.id, "writes", ORDERS_ID, "the old shop writes orders", heading),
      createRelationOfTheShop(ORDER_SERVICE.id, "writes", ORDERS_ID, "the order service writes orders", "After the move"),
    ]);

    // when
    const { decision } = decideOnTheOrders(file, { changes: BOTH_CHANGE_IT, lasts: ["not said", "stays"], wordsOnTheTime: heading });

    // then
    assert.equal(decision.consider, QUESTION_ON_THE_OLD_SHOP);
  });
}

test("should show the write under each of its headings when 2 headings state it in the same words", () => {
  // given
  const file = createShopThatMoves([createRelationOfTheShop(OLD_SHOP.id, "writes", ORDERS_ID, "the old shop writes orders", "Target")]);

  // when
  const { messageByQuestionIdMap } = decideOnTheOrders(file, { changes: BOTH_CHANGE_IT, lasts: ["stays", "stays"] });

  // then
  assert.ok(messageByQuestionIdMap.get("IM10").includes("1. Old shop | stated as: under Today: the old shop writes orders; under Target: the old shop writes orders |"));
  assert.ok(messageByQuestionIdMap.get("IM9").includes("1. Old shop | stated as: the old shop writes orders\n"));
});
