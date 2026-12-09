import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));

const INVOICE_FILE = "billing/src/main/java/com/fable/billing/Invoice.java";

const INVOICE_PATCH = [
  `diff --git a/${INVOICE_FILE} b/${INVOICE_FILE}`,
  `--- a/${INVOICE_FILE}`,
  `+++ b/${INVOICE_FILE}`,
  "@@ -3,2 +3,3 @@",
  " public class Invoice {",
  "+  private final Money total;",
  "   private final Customer customer;",
].join("\n");

const REMOVED_INVOICE_PATCH = [
  `diff --git a/${INVOICE_FILE} b/${INVOICE_FILE}`,
  "deleted file mode 100644",
  `--- a/${INVOICE_FILE}`,
  "+++ /dev/null",
  "@@ -1,1 +0,0 @@",
  "-public class Invoice {}",
].join("\n");

const INVOICE_TEXT = [
  "package com.fable.billing;",
  "",
  "public class Invoice {",
  "  private final Money total;",
  "  private final Customer customer;",
  "}",
];

const invoiceFileOf = patch => new ChangeReader(null, patch, []).files[0];

test("should read only the lines the hunk shows when the invoice file is read from a patch", () => {
  // given
  const invoice = invoiceFileOf(INVOICE_PATCH);
  const hunk = invoice.hunks[0];

  // when
  const added = invoice.readNumberedLines();
  const shown = invoice.readNumberedNewLines();
  const around = invoice.readNumberedLinesAround(hunk);
  const spanLines = invoice.readLinesWithin({ from: 3, to: 5 });

  // then
  assert.deepEqual(added.map(numberedLine => numberedLine.line), [4]);
  assert.deepEqual(shown.map(numberedLine => numberedLine.text), ["public class Invoice {", "  private final Money total;", "  private final Customer customer;"]);
  assert.deepEqual(around.map(numberedLine => numberedLine.line), [3, 4, 5]);
  assert.deepEqual(spanLines, []);
});

test("should read every line of the invoice file when the whole text of the file is held", () => {
  // given
  const invoice = invoiceFileOf(INVOICE_PATCH);
  invoice.lines = INVOICE_TEXT;

  // when
  const added = invoice.readNumberedLines();
  const around = invoice.readNumberedLinesAround(invoice.hunks[0]);
  const readings = invoice.readNumberedReadings(hunk => hunk.newLines);
  const spanLines = invoice.readLinesWithin({ from: 3, to: 4 });

  // then
  assert.equal(added.length, INVOICE_TEXT.length);
  assert.deepEqual(around.map(numberedLine => numberedLine.line), [1, 2, 3, 4, 5, 6]);
  assert.equal(readings.length, 1);
  assert.deepEqual(spanLines, ["public class Invoice {", "  private final Money total;"]);
  assert.deepEqual(invoice.textStretches, [{ first: 1, lines: INVOICE_TEXT }]);
});

test("should say the invoice file no longer exists after a change that deletes it", () => {
  // given
  const changed = invoiceFileOf(INVOICE_PATCH);
  const removed = invoiceFileOf(REMOVED_INVOICE_PATCH);

  // when
  const changedExists = changed.existsAfterTheChange;
  const removedExists = removed.existsAfterTheChange;

  // then
  assert.equal(changedExists, true);
  assert.equal(removedExists, false);
});
