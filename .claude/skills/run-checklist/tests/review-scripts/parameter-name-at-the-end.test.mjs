import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readParameterName } = await import(path.join(scripts, "code/extract/abstractions/method/generic/signatures/ParameterLists.mjs"));

test("should read the passenger name as the last word of a parameter that puts its type first", () => {
  // given
  const parameter = " final Passenger passenger ";

  // when
  const name = readParameterName(parameter);

  // then
  assert.equal(name, "passenger");
});

test("should read no name from a parameter that ends in punctuation", () => {
  // given
  const parameter = "Map<String, Seat>";

  // when
  const name = readParameterName(parameter);

  // then
  assert.equal(name, undefined);
});
