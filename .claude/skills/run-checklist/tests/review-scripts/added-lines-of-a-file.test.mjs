import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { findAddedLinesOfTheFile } = await import(path.join(scripts, "code/index.mjs"));

test("should give the added lines of the invoice service and none for a file the change did not touch", () => {
  // given
  const addedLinesByPath = new Map([["src/billing/InvoiceService.java", new Set([12, 13, 27])]]);

  // when
  const ofTheInvoiceService = findAddedLinesOfTheFile(addedLinesByPath, "src/billing/InvoiceService.java");
  const ofAnUntouchedFile = findAddedLinesOfTheFile(addedLinesByPath, "src/billing/TaxCalculator.java");

  // then
  assert.deepEqual([...ofTheInvoiceService], [12, 13, 27]);
  assert.deepEqual([...ofAnUntouchedFile], []);
});
