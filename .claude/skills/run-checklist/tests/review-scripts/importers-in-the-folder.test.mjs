import { createTemporaryFolder } from "./temporary-folders.mjs";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

after(removeScratchRepositories);

const REVIEW = path.join(scripts, "runReview.mjs");

const LABELS = "bakery/src/labels";

const runFolders = [];

after(() => { for (const folder of runFolders) fs.rmSync(folder, { recursive: true, force: true }); });

const review = (...args) => execFileSync("node", [REVIEW, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

const newRunFolder = () => {
  const folder = createTemporaryFolder("laminar-importers-run-");
  runFolders.push(folder);
  return folder;
};

const preparedRunFromPatch = (base, change) => {
  const run = newRunFolder();
  const patchFile = path.join(run, "change.diff");
  fs.writeFileSync(patchFile, scratchChange(base, change).diff);
  review("extract", "--run", run, "--diff", patchFile);
  review("prepare", "--run", run);
  return run;
};

const preparedRunFromRepository = (base, change) => {
  const run = newRunFolder();
  const { repository } = scratchChange(base, change);
  review("extract", "--run", run, "--repo", repository, "--range", "main...change");
  review("prepare", "--run", run);
  return run;
};

const fileListOfTheFolder = (run, folder) => {
  const prepared = JSON.parse(fs.readFileSync(path.join(run, "prepare.json"), "utf8"));
  const codeUnderReview = prepared.codeUnderReview.find(held => held.judgeType === "judge-simplicity-module" && held.path === folder);
  return codeUnderReview.slice.sections.find(section => section.section === "fileList").lines;
};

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
  const run = preparedRunFromPatch(base, THE_LABEL_FOLDER);

  // then
  assert.deepEqual(fileListOfTheFolder(run, LABELS), [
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
  const run = preparedRunFromRepository(base, change);

  // then
  assert.deepEqual(fileListOfTheFolder(run, LABELS), [
    `${LABELS}/LabelPrinting.ts`,
    `${LABELS}/OvenTicket.ts · imported by: LabelPrinting.ts`,
    `${LABELS}/PriceLine.ts · imported by: ShelfLabel.ts`,
    `${LABELS}/ShelfLabel.ts · imported by: LabelPrinting.ts`,
  ]);
});
