import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const WRITE_BLIND_SHEET = path.join(import.meta.dirname, "../scripts/write-blind-sheet.mjs");
const CART_RESULT = { form: "short-question", run: "run-1", document: "cart.md", check: "PF", abstraction: "Cart", lines: [4, 5], text: "The name hides the coupon." };

function writeSheet(context, foundResults, { keyFolder = "keys" } = {}) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "blind-sheet-"));
  context.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const resultsFile = path.join(folder, "results.json");
  const sheetFile = path.join(folder, "judge", "sheet.md");
  const keyFile = path.join(folder, keyFolder, "key.json");
  fs.writeFileSync(resultsFile, JSON.stringify(foundResults));
  const run = spawnSync(process.execPath, [WRITE_BLIND_SHEET, "--results", resultsFile, "--sheet", sheetFile, "--key", keyFile], { encoding: "utf8" });

  return { run, sheet: readIfWritten(sheetFile), key: JSON.parse(readIfWritten(keyFile) || "[]") };
}

function readIfWritten(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
}

test("should name no form and no run on the sheet and name both in the key", (context) => {
  // when
  const { sheet, key } = writeSheet(context, [CART_RESULT]);

  // then
  assert.match(sheet, /### 1\n\n- Check: PF\n- Abstraction: Cart\n- Lines: 4, 5/);
  assert.doesNotMatch(sheet, /short-question|run-1/);
  assert.deepEqual(key[0].foundBy, [{ form: "short-question", run: "run-1" }]);
});

test("should join 2 results when check, abstraction and lines are equal", (context) => {
  // given
  const sameResultOfAnotherForm = { ...CART_RESULT, form: "long-question", lines: [5, 4], text: "The coupon has no name." };

  // when
  const { key } = writeSheet(context, [CART_RESULT, sameResultOfAnotherForm]);

  // then
  assert.deepEqual(key.map((entry) => entry.foundBy.map((source) => source.form)), [["short-question", "long-question"]]);
});

test("should give only the count when a result touches a held-out line", (context) => {
  // given
  const heldOutResult = { ...CART_RESULT, abstraction: "Coupon", touchesHeldOutLine: true };

  // when
  const { run, sheet } = writeSheet(context, [CART_RESULT, heldOutResult]);

  // then
  assert.doesNotMatch(sheet, /Coupon/);
  assert.match(run.stdout, /1 result\(s\) on the sheet, 1 left out/);
});

test("should give the same order when the results arrive in another order", (context) => {
  // given
  const results = ["Cart", "Order", "Coupon", "Stock"].map((abstraction) => ({ ...CART_RESULT, abstraction }));

  // when
  const { sheet } = writeSheet(context, results);
  const { sheet: sheetOfReversedResults } = writeSheet(context, results.toReversed());

  // then
  assert.equal(sheet, sheetOfReversedResults);
});

test("should refuse to write when the key would stand beside the sheet", (context) => {
  // when
  const { run, sheet } = writeSheet(context, [CART_RESULT], { keyFolder: "judge" });

  // then
  assert.equal(run.status, 2);
  assert.equal(sheet, "");
});

test("should refuse a result when a field is missing", (context) => {
  // given
  const { check, ...resultWithNoCheck } = CART_RESULT;

  // when
  const { run, sheet } = writeSheet(context, [resultWithNoCheck]);

  // then
  assert.match(run.stderr, /result 1 has no check/);
  assert.equal(sheet, "");
});
