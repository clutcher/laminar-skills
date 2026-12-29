import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { removeScratchRepositories } from "./scratch-change.mjs";
import { planTheReviewOfAChange, planTheReviewOfAPatch } from "./review-of-a-change-fixture.mjs";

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

const listClassCalls = review => review.listJudgeCalls("judge-simplicity-class");

const readHeadLine = call => call.text.split("\n")[0];

test("should read an imported function and a class imported from its own file as no nested type, so neither becomes a class of its own", () => {
  // given
  const review = planTheReviewOfAChange(BASE, CHANGE);

  // when
  const displayNames = listClassCalls(review).map(item => item.shownName);

  // then
  assert.deepEqual(displayNames.filter(displayName => displayName.includes(".")), []);
});

test("should call a file of functions a file in the head of the class judge's input", () => {
  // given
  const review = planTheReviewOfAChange(BASE, CHANGE);
  const fileOfFunctions = listClassCalls(review).find(item => item.path === `${BILLING}/MooringFee.ts`);

  // when
  const head = readHeadLine(fileOfFunctions);

  // then
  assert.equal(head, `### ${fileOfFunctions.id} · file \`MooringFee\``);
});

test("should call a class a class in the head of the class judge's input", () => {
  // given
  const review = planTheReviewOfAChange(BASE, CHANGE);
  const declaredClass = listClassCalls(review).find(item => item.path === `${BILLING}/InvoiceDesk.ts`);

  // when
  const head = readHeadLine(declaredClass);

  // then
  assert.equal(head, `### ${declaredClass.id} · class \`InvoiceDesk\``);
});

test("should call a class a class where the change shows only lines inside it, because the head of the class lies outside what the change shows", () => {
  // given
  const review = planTheReviewOfAPatch(`${PATCH_INSIDE_A_CLASS.join("\n")}\n`);

  // when
  const heads = listClassCalls(review).map(readHeadLine);

  // then
  assert.ok(heads.length > 0);
  assert.equal(heads.some(head => head.includes(" · file ")), false);
});

test("should call a file a class where it declares a type of its own name beside other types", () => {
  // given
  const review = planTheReviewOfAChange(BASE, CHANGE);
  const fileWithItsType = listClassCalls(review).find(item => item.path === `${BILLING}/TariffTable.ts` && item.name === "TariffTable");

  // when
  const head = readHeadLine(fileWithItsType);

  // then
  assert.equal(head, `### ${fileWithItsType.id} · class \`TariffTable\``);
});
