import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { NameDifference, findDifferenceOfPossiblySameNames } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "join/NameKey.mjs"));
const { createNameKeyOfAThing } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "../../abstractions/NameKeyCreation.mjs"));

test("should give 1 key to names that differ in case, camelCase, word marks and quotes", () => {
  // given
  const names = ["OrderService", "order-service", "order_service", "**Order service**", "\"Order\nservice\""];

  // when
  const keys = names.map(createNameKeyOfAThing);

  // then
  assert.deepEqual(keys, names.map(() => "order service"));
});

test("should keep the words of a name as they are", () => {
  assert.equal(createNameKeyOfAThing("Orders service"), "orders service");
  assert.equal(createNameKeyOfAThing("XMLParser APIs"), "xml parser apis");
});

test("should name the difference of 2 names that may be 1 thing", () => {
  // given
  const pairs = [["Courier service", "Couriers service"], ["OMS", "Order management service"], ["Parcel job", "Parcel job runner"]];

  // when
  const differences = pairs.map(([left, right]) => findDifferenceOfPossiblySameNames(left, right));

  // then
  assert.deepEqual(differences, [NameDifference.PLURAL, NameDifference.FIRST_LETTERS, NameDifference.ONE_MORE_WORD]);
});

test("should not take equal names or names of different words as maybe 1 thing", () => {
  assert.equal(findDifferenceOfPossiblySameNames("OrderService", "order service"), undefined);
  assert.equal(findDifferenceOfPossiblySameNames("Order service", "Parcel service"), undefined);
});
