import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildWholeWordPattern, buildWholeWordShapePattern } = await import(path.join(scripts, "code/index.mjs"));

test("should find the name of an order total only where it stands as a whole word", () => {
  // given
  const pattern = buildWholeWordPattern("orderTotal");

  // when
  const standsAlone = pattern.test("const tax = orderTotal * rate;");
  const insideALongerName = pattern.test("const tax = orderTotalWithTax * rate;");
  const afterADollar = pattern.test("const tax = $orderTotal * rate;");

  // then
  assert.equal(standsAlone, true);
  assert.equal(insideALongerName, false);
  assert.equal(afterADollar, false);
});

test("should find every whole word of a shape and skip the ones inside longer names", () => {
  // given
  const pattern = buildWholeWordShapePattern("MAX_[A-Z]+", "g");

  // when
  const found = [..."if (retries > MAX_RETRIES || waits > XMAX_WAITS) return MAX_WAITS;".matchAll(pattern)].map(match => match[0]);

  // then
  assert.deepEqual(found, ["MAX_RETRIES", "MAX_WAITS"]);
});
