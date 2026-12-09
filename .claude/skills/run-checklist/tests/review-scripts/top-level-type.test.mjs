import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { isATopLevelType, NO_ENCLOSING_HEAD } = await import(path.join(scripts, "code/inputs/source/declarations/SourceHeads.mjs"));

test("should take an invoice class that no declaration holds as a top level type", () => {
  // given
  const invoice = { scale: "CLASS", name: "Invoice", enclosingHeadOrder: NO_ENCLOSING_HEAD };

  // when
  const isTop = isATopLevelType(invoice);

  // then
  assert.equal(isTop, true);
});

test("should not take a line item class held by the invoice as a top level type", () => {
  // given
  const lineItem = { scale: "CLASS", name: "LineItem", enclosingHeadOrder: 0 };

  // when
  const isTop = isATopLevelType(lineItem);

  // then
  assert.equal(isTop, false);
});

test("should take a class read from a hunk context with no holder at all as a top level type", () => {
  // given
  const readFromTheContext = { scale: "CLASS", name: "OrderService", scope: "" };

  // when
  const isTop = isATopLevelType(readFromTheContext);

  // then
  assert.equal(isTop, true);
});
