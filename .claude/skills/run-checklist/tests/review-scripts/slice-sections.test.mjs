import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readSliceSections } = await import(path.join(scripts, "review/prepare/formats/SliceFormat.mjs"));

test("should give the sections of the slice of a payment method and none for an abstraction with no slice", () => {
  // given
  const ownLines = { section: "ownLines", lines: ["14: return amount.multiply(rate);"] };
  const paymentMethod = { path: "src/payments/PaymentService.java", slice: { sections: [ownLines] } };
  const withNoSlice = { path: "src/payments/PaymentService.java" };

  // when
  const sections = readSliceSections(paymentMethod);
  const noSections = readSliceSections(withNoSlice);

  // then
  assert.deepEqual(sections, [ownLines]);
  assert.deepEqual(noSections, []);
});
