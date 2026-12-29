import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstraction, createAbstractionsFile, createPlace, createStatedText } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createPlanFilter } from "./planFixture.mjs";
import { CHECKS_OF_THE_COGNITIVE_FAILURES } from "./resultsFixture.mjs";

const { NotCheckedCause, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");

const MISLEADING_NAME = CHECKS_OF_THE_COGNITIVE_FAILURES.find(({ id }) => id === "PF/misleadingName");

const createShopFileWithTheSource = source => {
  const place = { ...createPlace(3), source };
  const order = createAbstraction({ id: "document:/order", name: "Order", namePlace: place, places: [place], visiblePart: createStatedText("cancels the payment", place) });
  return createAbstractionsFile([order]);
};

const matchTheOrder = (source, checkIds) => matchChecksToAbstractions(createShopFileWithTheSource(source), [MISLEADING_NAME], [], createPlanFilter({ checkIds }));

test("should not ask whether a name in code misleads where the run names no check", () => {
  // given
  const source = "shop/order.js";

  // when
  const { pairs, unsent } = matchTheOrder(source, []);

  // then
  assert.deepEqual(pairs, []);
  assert.deepEqual(unsent.map(({ notCheckedReason }) => notCheckedReason.cause), [NotCheckedCause.NAMED_IN_CODE]);
});

test("should ask whether a name in code misleads where the run names Prediction Failure", () => {
  // given
  const source = "shop/order.js";

  // when
  const { pairs } = matchTheOrder(source, ["PF"]);

  // then
  assert.deepEqual(pairs.map(({ target }) => target.ids[0]), ["document:/order"]);
});

test("should ask whether a name in a document misleads where the run names no check", () => {
  // given
  const source = "shop-design.md";

  // when
  const { pairs } = matchTheOrder(source, []);

  // then
  assert.deepEqual(pairs.map(({ target }) => target.ids[0]), ["document:/order"]);
});

test("should ask whether a name in a plain text document misleads where the run names no check", () => {
  // given
  const source = "shop-design.txt";

  // when
  const { pairs } = matchTheOrder(source, []);

  // then
  assert.deepEqual(pairs.map(({ target }) => target.ids[0]), ["document:/order"]);
});
