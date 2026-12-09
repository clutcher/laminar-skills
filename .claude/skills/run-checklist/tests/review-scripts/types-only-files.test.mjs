import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { isAFileWithBehavior, isATypesOnlyFile } = await import(path.join(scripts, "code/index.mjs"));

test("should read an order schema as types only and an order service as behavior", () => {
  // given
  const schema = "schema/order.graphql";
  const service = "src/orders/OrderService.java";

  // when
  const schemaHoldsTypesOnly = isATypesOnlyFile(schema);
  const serviceHoldsTypesOnly = isATypesOnlyFile(service);

  // then
  assert.equal(schemaHoldsTypesOnly, true);
  assert.equal(isAFileWithBehavior(schema), false);
  assert.equal(serviceHoldsTypesOnly, false);
  assert.equal(isAFileWithBehavior(service), true);
});

test("should read a release note in no known language as neither types only nor behavior", () => {
  // given
  const releaseNote = "docs/RELEASE-NOTES.txt";

  // when
  const typesOnly = isATypesOnlyFile(releaseNote);
  const behavior = isAFileWithBehavior(releaseNote);

  // then
  assert.equal(typesOnly, false);
  assert.equal(behavior, false);
});
