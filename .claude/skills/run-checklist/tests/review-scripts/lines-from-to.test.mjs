import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { listLinesFromTo } = await import(path.join(scripts, "review/prepare/abstractions/lookups/FileLines.mjs"));

test("should list every line of an invoice method from its first line to its last line", () => {
  // given
  const firstLineOfCalculateInvoiceTotal = 42;
  const lastLineOfCalculateInvoiceTotal = 46;

  // when
  const lines = listLinesFromTo(firstLineOfCalculateInvoiceTotal, lastLineOfCalculateInvoiceTotal);

  // then
  assert.deepEqual(lines, [42, 43, 44, 45, 46]);
});

test("should list the single line of a one-line getter when it starts and ends on the same line", () => {
  // given
  const lineOfGetCustomerName = 17;

  // when
  const lines = listLinesFromTo(lineOfGetCustomerName, lineOfGetCustomerName);

  // then
  assert.deepEqual(lines, [17]);
});

test("should list no lines when the last line comes before the first line", () => {
  // given
  const firstLine = 30;
  const lastLineBeforeTheFirst = 28;

  // when
  const lines = listLinesFromTo(firstLine, lastLineBeforeTheFirst);

  // then
  assert.deepEqual(lines, []);
});
