import test from "node:test";
import assert from "node:assert/strict";
import { createRelationOfTheShop, createShopOfTheWriters, decideOnTheOrders, ORDERS_ID } from "./dataRunFixture.mjs";

const WEB_SHOP = Object.freeze({ id: "design:/web-shop", name: "Web shop" });

const TILL = Object.freeze({ id: "design:/till", name: "Till" });

const PACKING_TABLET = Object.freeze({ id: "design:/packing-tablet", name: "Packing tablet" });

const createShop = (...writers) => createShopOfTheWriters(writers, writers.map(({ id, name }) => createRelationOfTheShop(id, "writes", ORDERS_ID, `the ${name} writes orders`, "Work")));

const SHOP_WITH_TWO_WRITERS = createShop(WEB_SHOP, TILL);

const BOTH_CHANGE_IT = Object.freeze({ changes: ["itself", "itself"], lasts: ["stays", "stays"] });

const TWO_OWNERS = "Web shop and Till each change orders on their own. No 1 abstraction owns the change.";

test("should pass when every writer only adds its own", () => {
  // when
  const { decision } = decideOnTheOrders(SHOP_WITH_TWO_WRITERS, { ...BOTH_CHANGE_IT, does: ["only adds", "only adds"] });

  // then
  assert.equal(decision, undefined);
});

test("should find 2 owners when 1 writer changes what the other one adds", () => {
  // when
  const { decision } = decideOnTheOrders(SHOP_WITH_TWO_WRITERS, { ...BOTH_CHANGE_IT, does: ["only adds", "changes"] });

  // then
  assert.equal(decision.why, TWO_OWNERS);
});

for (const [condition, wordsOnTheWrite] of [["no words of the text say it", ""], ["the text does not hold the copied words", "hangs a new order beside the others"]]) {
  test(`should find 2 owners when both writers only add and ${condition}`, () => {
    // when
    const { decision } = decideOnTheOrders(SHOP_WITH_TWO_WRITERS, { ...BOTH_CHANGE_IT, does: ["only adds", "only adds"], wordsOnTheWrite });

    // then
    assert.equal(decision.why, TWO_OWNERS);
  });
}

test("should keep the finding on 1 piece of data when the writers of another piece only add", () => {
  // given
  const shared = [{ data: "notes", writers: [1, 2] }, { data: "status", writers: [2, 3] }];
  const answers = { changes: ["itself", "itself", "itself"], lasts: ["stays", "stays", "stays"], does: ["only adds", "only adds", "changes"], shared };

  // when
  const { decision } = decideOnTheOrders(createShop(WEB_SHOP, TILL, PACKING_TABLET), answers);

  // then
  assert.equal(decision.why, "Till and Packing tablet each change orders on their own: status. No 1 abstraction owns the change.");
});

for (const [condition, answers] of [
  ["1 writer asks the owner", { changes: ["asks the owner", "itself"], lasts: ["stays", "stays"] }],
  ["1 writer ends", { changes: ["itself", "itself"], lasts: ["ends", "stays"] }],
  ["the text does not say how 1 writer makes the change", { changes: ["not said", "itself"], lasts: ["stays", "stays"] }],
]) {
  test(`should not ask who changes what another wrote when ${condition}`, () => {
    // when
    const { messageByQuestionIdMap } = decideOnTheOrders(SHOP_WITH_TWO_WRITERS, answers);

    // then
    assert.equal(messageByQuestionIdMap.has("IM12"), false);
  });
}

test("should ask nothing of the writer when only 1 writer asks nobody and the text does not say how it makes the change", () => {
  // when
  const { decision } = decideOnTheOrders(SHOP_WITH_TWO_WRITERS, { changes: ["asks the owner", "not said"], lasts: ["stays", "stays"] });

  // then
  assert.equal(decision, undefined);
});

const OWNERSHIP_OF_THE_TILL = createRelationOfTheShop(TILL.id, "owns", ORDERS_ID, "the Till owns orders", "Work");

const createShopWithAnOwner = () => {
  const shop = createShop(WEB_SHOP, TILL);
  return { ...shop, relations: [...shop.relations, OWNERSHIP_OF_THE_TILL] };
};

test("should pass when the writer beside the owner only adds its own", () => {
  // when
  const { decision } = decideOnTheOrders(createShopWithAnOwner(), { ...BOTH_CHANGE_IT, does: ["only adds", "changes"] });

  // then
  assert.equal(decision, undefined);
});

test("should find the change beside the owner when the other writer changes what the owner wrote", () => {
  // when
  const { decision } = decideOnTheOrders(createShopWithAnOwner(), { ...BOTH_CHANGE_IT, does: ["changes", "only adds"] });

  // then
  assert.equal(decision.why, "Till owns orders, and Web shop changes it too.");
});
