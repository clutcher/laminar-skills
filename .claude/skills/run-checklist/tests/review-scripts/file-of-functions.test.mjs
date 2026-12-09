import { createTemporaryFolder } from "./temporary-folders.mjs";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));

after(removeScratchRepositories);

const BILLING = "harbour-desk/src/billing";

const BASE = {
  [`${BILLING}/MooringFee.ts`]: [
    "export const formatMooringFee = (euros: number): string => `${euros.toFixed(2)} EUR`;",
  ],
  [`${BILLING}/BerthInvoice.ts`]: [
    "export class BerthInvoice {",
    "  constructor(readonly berthId: string, readonly euros: number) {}",
    "}",
  ],
  [`${BILLING}/InvoiceDesk.ts`]: [
    "export class InvoiceDesk {",
    "  count(): number {",
    "    return 0;",
    "  }",
    "}",
  ],
};

const CHANGE = {
  [`${BILLING}/TariffTable.ts`]: [
    "export interface TariffRow {",
    "  readonly lengthMetres: number;",
    "  readonly euros: number;",
    "}",
    "",
    "export interface TariffTable {",
    "  readonly rows: TariffRow[];",
    "}",
  ],
  [`${BILLING}/MooringFee.ts`]: [
    "export const formatMooringFee = (euros: number): string => `${euros.toFixed(2)} EUR`;",
    "",
    "export const formatMooringFeeLine = (berthId: string, euros: number): string => `${berthId}: ${formatMooringFee(euros)}`;",
  ],
  [`${BILLING}/InvoiceDesk.ts`]: [
    "import { formatMooringFeeLine } from \"./MooringFee\";",
    "import { BerthInvoice } from \"./BerthInvoice\";",
    "",
    "export class InvoiceDesk {",
    "  describeInvoice(invoice: BerthInvoice): string {",
    "    return formatMooringFeeLine(invoice.berthId, invoice.euros);",
    "  }",
    "}",
  ],
};

const writtenExtract = step => {
  const folder = createTemporaryFolder("laminar-file-of-functions-run-");
  const written = step.writeTo(folder, step.run());
  fs.rmSync(folder, { recursive: true, force: true });
  return written;
};

const prepareTheChange = () => {
  const { repository } = scratchChange(BASE, CHANGE);
  return new PrepareStep(writtenExtract(new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], [])))).run();
};

const prepareThePatch = patchLines => {
  const folder = createTemporaryFolder("laminar-file-of-functions-patch-");
  const patchFile = path.join(folder, "change.diff");
  fs.writeFileSync(patchFile, patchLines.join("\n") + "\n");
  const prepared = new PrepareStep(writtenExtract(new WalkedExtract(ChangeReader.createFromPatch(patchFile, null, [])))).run();
  fs.rmSync(folder, { recursive: true, force: true });
  return prepared;
};

const PATCH_INSIDE_A_CLASS = [
  "diff --git a/harbour-desk/src/main/java/com/example/harbour/Berth.java b/harbour-desk/src/main/java/com/example/harbour/Berth.java",
  "--- a/harbour-desk/src/main/java/com/example/harbour/Berth.java",
  "+++ b/harbour-desk/src/main/java/com/example/harbour/Berth.java",
  "@@ -8,3 +8,7 @@ public class Berth {",
  "     private final int lengthMetres;",
  "+",
  "+    public boolean fitsVessel(int vesselLengthMetres) {",
  "+        return vesselLengthMetres <= lengthMetres;",
  "+    }",
  " ",
  "     public int lengthMetres() {",
  "         return lengthMetres;",
];

const classItemsOf = prepared => prepared.codeUnderReview.filter(item => item.judgeType === "judge-simplicity-class");

test("should read an imported function and a class imported from its own file as no nested type, so neither becomes a class of its own", () => {
  // given
  const prepared = prepareTheChange();

  // when
  const displayNames = classItemsOf(prepared).map(item => item.displayName);

  // then
  assert.deepEqual(displayNames.filter(displayName => displayName.includes(".")), []);
});

test("should call a file of functions a file in the head of the class judge's input", () => {
  // given
  const prepared = prepareTheChange();
  const fileOfFunctions = classItemsOf(prepared).find(item => item.path === `${BILLING}/MooringFee.ts`);

  // when
  const head = formatCodeUnderReviewText(selectSectionsReadByTheChecks(fileOfFunctions), { changedLines: prepared.changedLines }).split("\n")[0];

  // then
  assert.equal(head, `### ${fileOfFunctions.id} · file \`MooringFee\``);
});

test("should call a class a class in the head of the class judge's input", () => {
  // given
  const prepared = prepareTheChange();
  const declaredClass = classItemsOf(prepared).find(item => item.path === `${BILLING}/InvoiceDesk.ts`);

  // when
  const head = formatCodeUnderReviewText(selectSectionsReadByTheChecks(declaredClass), { changedLines: prepared.changedLines }).split("\n")[0];

  // then
  assert.equal(head, `### ${declaredClass.id} · class \`InvoiceDesk\``);
});

test("should call a class a class where the change shows only lines inside it, because the head of the class lies outside what the change shows", () => {
  // given
  const prepared = prepareThePatch(PATCH_INSIDE_A_CLASS);

  // when
  const heads = classItemsOf(prepared).map(item => formatCodeUnderReviewText(selectSectionsReadByTheChecks(item), { changedLines: prepared.changedLines }).split("\n")[0]);

  // then
  assert.ok(heads.length > 0);
  assert.equal(heads.some(head => head.includes(" · file ")), false);
});

test("should call a file a class where it declares a type of its own name beside other types", () => {
  // given
  const prepared = prepareTheChange();
  const fileWithItsType = classItemsOf(prepared).find(item => item.path === `${BILLING}/TariffTable.ts` && item.name === "TariffTable");

  // when
  const head = formatCodeUnderReviewText(selectSectionsReadByTheChecks(fileWithItsType), { changedLines: prepared.changedLines }).split("\n")[0];

  // then
  assert.equal(head, `### ${fileWithItsType.id} · class \`TariffTable\``);
});
