import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));

const INVOICE_FILE = "billing/src/main/java/com/example/billing/InvoiceTotals.java";

const keptGroup = {
  id: "G1",
  possibleFindings: [{
    id: "G1.1", codeUnderReviewId: "U1", check: "S2", scale: "VARIABLE", group: "Simplicity",
    name: "total", displayName: "total in InvoiceTotals#sum", file: INVOICE_FILE, line: 18,
    summary: "The name states the invoice total while the value holds the total before tax.",
  }],
};

const abstractionOf = (id, scale, displayName, changeKind, children = []) => ({ id, scale, displayName, changeKind, path: INVOICE_FILE, children });

const INVOICE_CHANGE = [
  abstractionOf("A1", "APPLICATION", "billing", "INTERNALS_CHANGED", [
    abstractionOf("A2", "MODULE", "billing/src/main/java/com/example/billing", "BOUNDARY_CHANGED", [
      abstractionOf("A3", "CLASS", "InvoiceTotals", "INTERNALS_CHANGED", [
        abstractionOf("A4", "METHOD", "InvoiceTotals#sum", "INTERNALS_CHANGED", [abstractionOf("A5", "VARIABLE", "total in InvoiceTotals#sum", "CREATED")]),
        abstractionOf("A6", "METHOD", "InvoiceTotals#round", "INTERNALS_CHANGED"),
      ]),
      abstractionOf("A7", "CLASS", "TaxRate", "CREATED", [abstractionOf("A8", "METHOD", "TaxRate#of", "CREATED")]),
      abstractionOf("A9", "CLASS", "LegacyTotals", "REMOVED"),
    ]),
  ]),
];

const runFolderWith = ({ groups, abstractions, files, changedLines = {} }) => {
  const folder = createTemporaryFolder("laminar-change-line-test-");
  fs.mkdirSync(path.join(folder, "returns"), { recursive: true });
  fs.writeFileSync(path.join(folder, "review-abstractions.json"), JSON.stringify({ mode: "PATCH", modeReason: "no tree was given", counts: { files, abstractions: 2 }, excluded: [], abstractions, changedLines }));
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ mode: "PATCH", notAnswered: [], counts: { codeUnderReview: 1 }, codeUnderReview: [] }));
  fs.writeFileSync(path.join(folder, "merge.json"), JSON.stringify({ counts: {}, sweep: {}, dropped: [], repaired: [], groups, items: [], coveredPaths: [] }));
  fs.writeFileSync(path.join(folder, "returns", "verdicts.json"), JSON.stringify({ verdicts: [], refutations: [], notVerified: [] }));
  return folder;
};

const renderedReportsOf = folder => {
  new RenderStep(folder, path.join(folder, "returns", "verdicts.json")).run().writeTo();
  const review = fs.readFileSync(path.join(folder, "review.md"), "utf8");
  const evidence = fs.readFileSync(path.join(folder, "review-evidence.md"), "utf8");
  fs.rmSync(folder, { recursive: true, force: true });
  return { review, evidence };
};

const THE_INVOICE_CHANGE_LINE = "The change created class `TaxRate` and removed class `LegacyTotals`. It changed method `InvoiceTotals#sum` and method `InvoiceTotals#round`, in 2 files.";

test("should write the change line from what the change created, removed and changed, naming the largest abstraction it created", () => {
  // given
  const folder = runFolderWith({ groups: [keptGroup], abstractions: INVOICE_CHANGE, files: 2 });

  // when
  const { review, evidence } = renderedReportsOf(folder);

  // then
  assert.ok(review.includes(`\n\n${THE_INVOICE_CHANGE_LINE}\n\n`));
  assert.ok(evidence.includes(`## The change\n\n${THE_INVOICE_CHANGE_LINE}`));
});

test("should write the same change line whether or not the draft held an item", () => {
  // given
  const withAnItem = runFolderWith({ groups: [keptGroup], abstractions: INVOICE_CHANGE, files: 2 });
  const withNoItem = runFolderWith({ groups: [], abstractions: INVOICE_CHANGE, files: 2 });

  // when
  const changeLines = [withAnItem, withNoItem].map(folder => renderedReportsOf(folder).review.split("\n\n")[1]);

  // then
  assert.deepEqual(changeLines, [THE_INVOICE_CHANGE_LINE, THE_INVOICE_CHANGE_LINE]);
});

test("should say the change created nothing when it only changed the inside of a method", () => {
  // given
  const onlyTheInside = [abstractionOf("A1", "CLASS", "InvoiceTotals", "INTERNALS_CHANGED", [abstractionOf("A2", "METHOD", "InvoiceTotals#sum", "INTERNALS_CHANGED")])];
  const folder = runFolderWith({ groups: [], abstractions: onlyTheInside, files: 1 });

  // when
  const { review } = renderedReportsOf(folder);

  // then
  assert.ok(review.includes("\n\nThe change created, moved and removed no abstraction. It changed method `InvoiceTotals#sum`, in 1 file.\n\n"));
});

test("should name 3 abstractions and count the rest when the change created more", () => {
  // given
  const manyCreated = [abstractionOf("A1", "MODULE", "billing/tax", "BOUNDARY_CHANGED", ["TaxRate", "TaxBand", "TaxZone", "TaxYear", "TaxCode"].map((name, order) => abstractionOf(`A${order + 2}`, "CLASS", name, "CREATED")))];
  const folder = runFolderWith({ groups: [], abstractions: manyCreated, files: 5 });

  // when
  const { review } = renderedReportsOf(folder);

  // then
  assert.ok(review.includes("The change created class `TaxRate`, class `TaxBand`, class `TaxZone` and 2 more. It changed no other abstraction, in 5 files."));
});

test("should name the field a class gained and leave out the local variables a method gained", () => {
  // given
  const fieldAndLocals = [abstractionOf("A1", "CLASS", "InvoiceTotals", "INTERNALS_CHANGED", [
    abstractionOf("A2", "VARIABLE", "taxRate in InvoiceTotals", "CREATED"),
    abstractionOf("A3", "METHOD", "InvoiceTotals#sum", "INTERNALS_CHANGED", [abstractionOf("A4", "VARIABLE", "subtotal in InvoiceTotals#sum", "CREATED")]),
  ])];
  const folder = runFolderWith({ groups: [], abstractions: fieldAndLocals, files: 1 });

  // when
  const { review } = renderedReportsOf(folder);

  // then
  assert.ok(review.includes("\n\nThe change created variable `taxRate in InvoiceTotals`. It changed method `InvoiceTotals#sum`, in 1 file.\n\n"));
});

test("should name the changed files when the change touched no abstraction above a local variable", () => {
  // given
  const onlyLocals = [abstractionOf("A1", "METHOD", "InvoiceTotals#sum", null, [abstractionOf("A2", "VARIABLE", "subtotal in InvoiceTotals#sum", "CREATED")])];
  const folder = runFolderWith({ groups: [], abstractions: onlyLocals, files: 1, changedLines: { [INVOICE_FILE]: { lines: [[18, 20]] } } });

  // when
  const { review } = renderedReportsOf(folder);

  // then
  assert.ok(review.includes(`\n\nThe change created, moved and removed no abstraction. It changed \`${INVOICE_FILE}\`.\n\n`));
});
