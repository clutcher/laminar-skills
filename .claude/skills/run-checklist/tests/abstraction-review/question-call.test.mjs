import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstractionsFile } from "./abstractionsFixture.mjs";
import { NO_NARROWINGS, createOrder } from "./matchFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createPlanFilter } from "./planFixture.mjs";
import { CHECKS_OF_THE_COGNITIVE_FAILURES } from "./resultsFixture.mjs";

const { matchChecksToAbstractions, createCallsOfTheStage } = await import("./handBuiltFilesFixture.mjs");
const { formatTargetText } = await import(path.join(ASK_SCRIPTS_FOLDER, "QuestionCall.mjs"));
const { TargetAbstractionIds } = await import(path.join(ASK_SCRIPTS_FOLDER, "../abstractions/TargetAbstractionIds.mjs"));

const MISLEADING_NAME = CHECKS_OF_THE_COGNITIVE_FAILURES.find(({ id }) => id === "PF/misleadingName");

const METHOD_IDS = ["add", "remove", "pay", "cancel", "refund"].map(name => `design:/order/${name}`);

const FIRST_CART_ID = "design:/web-cart/order";

const SECOND_CART_ID = "design:/shop-cart/order";

const createCallsOfTheNames = orders => {
  const { pairs } = matchChecksToAbstractions(createAbstractionsFile(orders), [MISLEADING_NAME], NO_NARROWINGS, createPlanFilter({}));
  return createCallsOfTheStage(pairs, () => undefined, 1);
};

test("should hold 1 target with 5 ids when 5 methods are judged together", () => {
  // when
  const target = new TargetAbstractionIds(METHOD_IDS);

  // then
  assert.deepEqual([formatTargetText(target), target.createKey()], [METHOD_IDS.join(", "), new TargetAbstractionIds([...METHOD_IDS].reverse()).createKey()]);
});

test("should name the inner part behind the id when a call asks about 1 inner part", () => {
  // when
  const text = formatTargetText(new TargetAbstractionIds([METHOD_IDS[0]]), 2);

  // then
  assert.equal(text, `${METHOD_IDS[0]} inner part 2`);
});

test("should give each of 12 classes its own call with its own target when their names differ", () => {
  // given
  const orders = Array.from({ length: 12 }, (_, index) => createOrder({ id: `design:/order-${index}`, name: `Order ${index}` }));

  // when
  const calls = createCallsOfTheNames(orders);

  // then
  assert.deepEqual(calls.map(call => call.target.ids), orders.map(order => [order.id]));
});

test("should ask 1 call under the first label when 2 abstractions give the same message", () => {
  // given
  const orders = [createOrder({ id: FIRST_CART_ID }), createOrder({ id: SECOND_CART_ID })];

  // when
  const calls = createCallsOfTheNames(orders);

  // then
  assert.deepEqual(calls.map(call => [call.label, call.target.ids]), [[`PF1 ${FIRST_CART_ID}`, [FIRST_CART_ID]]]);
});
