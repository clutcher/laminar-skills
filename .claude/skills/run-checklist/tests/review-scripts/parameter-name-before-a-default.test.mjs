import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readParameterName } = await import(path.join(scripts, "code/extract/abstractions/method/generic/signatures/ParameterLists.mjs"));

test("should read the seat number as the name of a record component that puts its type first", () => {
  // given
  const component = "int seatNumber";

  // when
  const name = readParameterName(component);

  // then
  assert.equal(name, "seatNumber");
});

test("should read the booking class as the name when the record component carries a default value", () => {
  // given
  const component = "string bookingClass = \"economy\"";

  // when
  const name = readParameterName(component);

  // then
  assert.equal(name, "bookingClass");
});

test("should read no name from a record component that ends in punctuation", () => {
  // given
  const component = "List<Passenger>";

  // when
  const name = readParameterName(component);

  // then
  assert.equal(name, undefined);
});
