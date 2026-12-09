import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { listLinesSpannedBy } = await import(path.join(scripts, "code/extract/calls/SourceLayout.mjs"));

test("should list every zero-based line index from the first to the last line when an invoice class spans lines 4 to 7", () => {
  // given
  const invoiceClass = { name: "Invoice", line: 4, to: 7 };

  // when
  const lines = listLinesSpannedBy(invoiceClass);

  // then
  assert.deepEqual(lines, [3, 4, 5, 6]);
});

test("should list the one line when a method to read the order total sits on a single line", () => {
  // given
  const readOrderTotal = { name: "readOrderTotal", line: 12, to: 12 };

  // when
  const lines = listLinesSpannedBy(readOrderTotal);

  // then
  assert.deepEqual(lines, [11]);
});
