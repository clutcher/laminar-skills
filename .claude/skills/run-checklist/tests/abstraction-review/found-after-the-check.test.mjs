import test from "node:test";
import assert from "node:assert/strict";
import { createAbstractionsOfTheReadings, createReading, createReadingAbstraction, createStatedTextOfTheLine } from "./documentExtractFixture.mjs";

const SHOP_LINES = Object.freeze(["# Shop design", "", "Order Service books each order."]);

test("should show what the quoted-name check dropped only as not read", () => {
  // given
  const relations = [{ relation: "writes", fromKey: "a", toKey: "b", text: createStatedTextOfTheLine("Order Service books each order.", 3) }];
  const reading = createReading([createReadingAbstraction("a", "Order Service", 3), createReadingAbstraction("b", "Parcel job", 3)], { relations });

  // when
  const { found } = createAbstractionsOfTheReadings(SHOP_LINES, [reading]);

  // then
  const [readPart, notReadPart] = found.split("NOT READ");
  assert.match(readPart, /^FOUND: 2 abstractions, 0 relations/);
  assert.equal(readPart.includes("Parcel job"), false);
  assert.match(notReadPart, /quoted-name check: design:\/parcel-job, name/);
});
