import test, { after } from "node:test";
import assert from "node:assert/strict";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";
import { planTheReviewOfAChange, planTheReviewOfAPatch } from "./review-of-a-change-fixture.mjs";
import { listLinesOfTheWholeSlice } from "./slices-of-the-judges.mjs";

after(removeScratchRepositories);

const LABELS = "bakery/src/labels";

const readFileList = review => listLinesOfTheWholeSlice(review.findJudgeCall("judge-simplicity-module", LABELS).judged, "fileList");

const THE_LABEL_FOLDER = {
  [`${LABELS}/PriceLine.ts`]: ["export class PriceLine {", "  constructor(readonly loafName: string, readonly priceInCents: number) {}", "}"],
  [`${LABELS}/ShelfLabel.ts`]: ["import { PriceLine } from \"./PriceLine\";", "", "export class ShelfLabel {", "  constructor(readonly lines: PriceLine[]) {}", "}"],
  [`${LABELS}/OvenTicket.ts`]: ["export class OvenTicket {", "  constructor(readonly batchNumber: number) {}", "}"],
  [`${LABELS}/LabelPrinting.ts`]: ["import { ShelfLabel } from \"./ShelfLabel\";", "import { OvenTicket } from \"./OvenTicket\";", "", "export function printLabels(label: ShelfLabel, ticket: OvenTicket): string {", "  return `${label.lines.length} ${ticket.batchNumber}`;", "}"],
};

test("should name the files of the same folder that import each listed file when the change is a patch", () => {
  // given
  const base = { "README.md": ["bakery"] };

  // when
  const review = planTheReviewOfAPatch(scratchChange(base, THE_LABEL_FOLDER).diff);

  // then
  assert.deepEqual(readFileList(review), [
    "file list: from the change only",
    `${LABELS}/LabelPrinting.ts`,
    `${LABELS}/OvenTicket.ts · imported by: LabelPrinting.ts`,
    `${LABELS}/PriceLine.ts · imported by: ShelfLabel.ts`,
    `${LABELS}/ShelfLabel.ts · imported by: LabelPrinting.ts`,
  ]);
});

test("should name an importer the change did not touch when the review reads the repository", () => {
  // given
  const { [`${LABELS}/LabelPrinting.ts`]: labelPrinting, ...base } = THE_LABEL_FOLDER;
  const change = { [`${LABELS}/LabelPrinting.ts`]: labelPrinting };

  // when
  const review = planTheReviewOfAChange(base, change);

  // then
  assert.deepEqual(readFileList(review), [
    `${LABELS}/LabelPrinting.ts`,
    `${LABELS}/OvenTicket.ts · imported by: LabelPrinting.ts`,
    `${LABELS}/PriceLine.ts · imported by: ShelfLabel.ts`,
    `${LABELS}/ShelfLabel.ts · imported by: LabelPrinting.ts`,
  ]);
});
