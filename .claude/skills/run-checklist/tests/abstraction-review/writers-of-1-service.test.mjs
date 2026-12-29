import test from "node:test";
import assert from "node:assert/strict";
import { createRelationOfTheShop, createShopOfTheWriters, decideOnTheOrders, ORDERS_ID } from "./dataRunFixture.mjs";

const SERVICE_ID = "design:/order-service";

const PLACE_ORDER_ID = "design:/order-service/place-order";

const CANCEL_ORDER_ID = "design:/order-service/cancel-order";

const TILL_ID = "design:/till";

const PAYMENT_ID = "design:/payment";

const SERVICE = Object.freeze({ id: SERVICE_ID, name: "Order service", innerAbstractionIds: [PLACE_ORDER_ID, CANCEL_ORDER_ID] });

const JOBS = Object.freeze([
  { id: PLACE_ORDER_ID, name: "Place order", enclosingAbstractionId: SERVICE_ID },
  { id: CANCEL_ORDER_ID, name: "Cancel order", enclosingAbstractionId: SERVICE_ID },
]);

const OTHERS = Object.freeze([{ id: TILL_ID, name: "Till" }, { id: PAYMENT_ID, name: "Payment" }]);

const createWrite = fromId => createRelationOfTheShop(fromId, "writes", ORDERS_ID, "writes orders");

const CALL_OF_THE_SERVICE = createRelationOfTheShop(SERVICE_ID, "calls", PAYMENT_ID, "asks for the money");

const bothChangeIt = Object.freeze({ changes: ["itself", "itself"], lasts: ["stays", "stays"] });

test("should ask for the part that makes the change when 2 jobs of 1 service change the data", () => {
  // given
  const shop = createShopOfTheWriters([SERVICE, ...JOBS, ...OTHERS], [createWrite(PLACE_ORDER_ID), createWrite(CANCEL_ORDER_ID), CALL_OF_THE_SERVICE]);

  // when
  const { decision } = decideOnTheOrders(shop, bothChangeIt);

  // then
  assert.equal(decision.consider, "Place order and Cancel order belong to Order service, and each changes orders on its own. Does 1 part of Order service make the change for all of them?");
});

test("should ask for the part that makes the change when only another part calls the service of both jobs", () => {
  // given
  const callOfTheTill = createRelationOfTheShop(TILL_ID, "calls", SERVICE_ID, "asks for an order");
  const shop = createShopOfTheWriters([SERVICE, ...JOBS, ...OTHERS], [createWrite(PLACE_ORDER_ID), createWrite(CANCEL_ORDER_ID), callOfTheTill]);

  // when
  const { decision } = decideOnTheOrders(shop, bothChangeIt);

  // then
  assert.ok(decision.consider.includes("belong to Order service"));
});

test("should ask for the part that makes the change when a heading stands between the service and its jobs", () => {
  // given
  const jobsId = "design:/order-service/jobs";
  const service = { ...SERVICE, innerAbstractionIds: [jobsId] };
  const heading = { id: jobsId, name: "Jobs", enclosingAbstractionId: SERVICE_ID, innerAbstractionIds: [PLACE_ORDER_ID, CANCEL_ORDER_ID] };
  const jobs = JOBS.map(job => ({ ...job, enclosingAbstractionId: jobsId }));
  const shop = createShopOfTheWriters([service, heading, ...jobs, ...OTHERS], [createWrite(PLACE_ORDER_ID), createWrite(CANCEL_ORDER_ID), CALL_OF_THE_SERVICE]);

  // when
  const { decision } = decideOnTheOrders(shop, bothChangeIt);

  // then
  assert.ok(decision.consider.includes("belong to Order service"));
});

test("should find 2 owners when the name around both jobs is only a heading", () => {
  // given
  const shop = createShopOfTheWriters([SERVICE, ...JOBS, ...OTHERS], [createWrite(PLACE_ORDER_ID), createWrite(CANCEL_ORDER_ID)]);

  // when
  const { decision } = decideOnTheOrders(shop, bothChangeIt);

  // then
  assert.equal(decision.why, "Place order and Cancel order each change orders on their own. No 1 abstraction owns the change.");
});

test("should find 2 owners when 1 of the writers stands outside the service", () => {
  // given
  const shop = createShopOfTheWriters([SERVICE, ...JOBS, ...OTHERS], [createWrite(PLACE_ORDER_ID), createWrite(TILL_ID), CALL_OF_THE_SERVICE]);

  // when
  const { decision } = decideOnTheOrders(shop, bothChangeIt);

  // then
  assert.equal(decision.why, "Place order and Till each change orders on their own. No 1 abstraction owns the change.");
});
