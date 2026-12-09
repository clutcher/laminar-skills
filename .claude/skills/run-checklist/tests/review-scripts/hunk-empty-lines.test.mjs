import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));

const LEDGER_FILE = "lending/src/main/java/com/fable/lending/domain/LoanLedger.java";
const RATE_FILE = "lending/src/main/java/com/fable/lending/domain/RatePolicy.java";

const GIT_BLANK_CONTEXT_LINE = " ";
const STRIPPED_BLANK_CONTEXT_LINE = "";

const SETTLED_IMPORT = "import com.fable.lending.domain.LoanEvent.Settled;";
const MONEY_IMPORT = "import com.fable.lending.domain.Money;";
const TARIFF_IMPORT = "import com.fable.lending.domain.Tariff;";

const fileHeaderOf = filePath => [
  `diff --git a/${filePath} b/${filePath}`,
  `--- a/${filePath}`,
  `+++ b/${filePath}`,
];

const importHunkOf = blankLine => [
  "@@ -8,4 +8,5 @@",
  " package com.fable.lending.domain;",
  blankLine,
  " import com.fable.lending.domain.LoanEvent.Renewed;",
  `+${SETTLED_IMPORT}`,
  ` ${MONEY_IMPORT}`,
];

const ledgerPatchWith = blankLine => [...fileHeaderOf(LEDGER_FILE), ...importHunkOf(blankLine)].join("\n");

const TWO_FILE_PATCH = [
  ...fileHeaderOf(LEDGER_FILE),
  ...importHunkOf(GIT_BLANK_CONTEXT_LINE),
  "",
  ...fileHeaderOf(RATE_FILE),
  "@@ -3,2 +3,3 @@",
  " package com.fable.lending.domain;",
  `+${TARIFF_IMPORT}`,
  " import com.fable.lending.domain.Term;",
].join("\n");

const filesOf = patch => new ChangeReader(null, patch, []).files;

const firstHunkOf = patch => filesOf(patch)[0].hunks[0];

test("should count a bare empty line inside a hunk as a blank context line when a tool stripped its leading space", () => {
  // given
  const patch = ledgerPatchWith(STRIPPED_BLANK_CONTEXT_LINE);

  // when
  const hunk = firstHunkOf(patch);

  // then
  assert.deepEqual(hunk.newLines[1], { line: 9, text: "", added: false });
  assert.deepEqual(hunk.numberedAddedLines, [{ line: 11, text: SETTLED_IMPORT, added: true }]);
});

test("should number a stripped hunk exactly as the git form numbers it when git wrote the blank context line as a single space", () => {
  // given
  const gitForm = ledgerPatchWith(GIT_BLANK_CONTEXT_LINE);
  const strippedForm = ledgerPatchWith(STRIPPED_BLANK_CONTEXT_LINE);

  // when
  const gitLines = firstHunkOf(gitForm).newLines;
  const strippedLines = firstHunkOf(strippedForm).newLines;

  // then
  assert.deepEqual(strippedLines, gitLines);
  assert.deepEqual(gitLines.at(-1), { line: 12, text: MONEY_IMPORT, added: false });
});

test("should leave the empty line before the next file out of a hunk the header already counts as complete", () => {
  // given
  const patch = TWO_FILE_PATCH;

  // when
  const [ledger, rate] = filesOf(patch);

  // then
  assert.equal(ledger.hunks[0].newLines.length, 5);
  assert.deepEqual(ledger.hunks[0].newLines.at(-1), { line: 12, text: MONEY_IMPORT, added: false });
  assert.deepEqual(rate.hunks[0].numberedAddedLines, [{ line: 4, text: TARIFF_IMPORT, added: true }]);
});
