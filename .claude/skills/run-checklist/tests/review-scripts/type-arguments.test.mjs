import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { parseTypeArguments } = await import(path.join(scripts, "code/inputs/source/text/TypeText.mjs"));

test("should read the type arguments of a nullable Kotlin repository result", () => {
  // given
  const text = "Page<Order>?";

  // when
  const typeArguments = parseTypeArguments(text);

  // then
  assert.deepEqual(typeArguments, ["Order"]);
});

test("should keep a function type with its own parameters as one type argument", () => {
  // given
  const text = "Map<CustomerId, (Order, Invoice) -> Receipt>";

  // when
  const typeArguments = parseTypeArguments(text);

  // then
  assert.deepEqual(typeArguments, ["CustomerId", "(Order, Invoice) -> Receipt"]);
});

test("should read the type arguments of a Rust path type", () => {
  // given
  const text = "std::collections::HashMap<AccountId, Balance>";

  // when
  const typeArguments = parseTypeArguments(text);

  // then
  assert.deepEqual(typeArguments, ["AccountId", "Balance"]);
});
