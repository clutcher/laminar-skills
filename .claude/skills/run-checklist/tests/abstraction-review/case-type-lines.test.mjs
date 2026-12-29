import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const SCRIPT = path.resolve(import.meta.dirname, "../../../run-eval/scripts/version-5/replace-type-lines.mjs");

const createCaseText = lineOfTheType => ["### E1. `design:/order`", "", "- Check: Unnamed Part Failure", ...lineOfTheType, "- Name: `Order`", ""].join("\n");

function writeTheCaseFiles(lineByFileNameMap) {
  const casesFolder = createTemporaryFolder("case-type-lines-");
  fs.mkdirSync(path.join(casesFolder, "a-case"));
  for (const [fileName, line] of lineByFileNameMap) fs.writeFileSync(path.join(casesFolder, "a-case", fileName), createCaseText([line]));
  return casesFolder;
}

const readTheCaseFile = (casesFolder, fileName) => fs.readFileSync(path.join(casesFolder, "a-case", fileName), "utf8");

const replaceTheTypeLines = casesFolder => spawnSync(process.execPath, [SCRIPT, casesFolder], { encoding: "utf8" });

test("shouldRemoveTheTypeLineOfNoScaleAndPrintOnlyCountsWhenItWalksAFolder", () => {
  const casesFolder = writeTheCaseFiles(new Map([["expected.md", "- Type: `generic-abstraction`"], ["document.md", "- Type: `generic-abstraction`"]]));

  const run = replaceTheTypeLines(casesFolder);

  assert.equal(run.status, 0);
  assert.equal(run.stdout, "1 case file(s): 1 line(s) removed, 0 line(s) changed to a scale, 0 line(s) left, 0 column(s) removed, 0 column(s) left\n");
  assert.equal(readTheCaseFile(casesFolder, "expected.md"), createCaseText([]));
  assert.equal(readTheCaseFile(casesFolder, "document.md"), createCaseText(["- Type: `generic-abstraction`"]));
});

test("shouldChangeTheTypeLineToAScaleLineWhenItNamesAScale", () => {
  const casesFolder = writeTheCaseFiles(new Map([["held-out.md", "- Type: `method-scale`"]]));

  replaceTheTypeLines(casesFolder);

  assert.equal(readTheCaseFile(casesFolder, "held-out.md"), createCaseText(["- Scale: `method`"]));
});

test("shouldLeaveTheLineAndExitWithOneWhenItsTypeIsUnknown", () => {
  const casesFolder = writeTheCaseFiles(new Map([["expected.md", "- Type: `shelf-scale`"]]));

  const run = replaceTheTypeLines(casesFolder);

  assert.equal(run.status, 1);
  assert.equal(run.stdout, "1 case file(s): 0 line(s) removed, 0 line(s) changed to a scale, 1 line(s) left, 0 column(s) removed, 0 column(s) left\n");
  assert.equal(readTheCaseFile(casesFolder, "expected.md"), createCaseText(["- Type: `shelf-scale`"]));
});

const createJudgeFile = (header, rows) => ["## Simple forms", "", ...header, ...rows, "", "Text | with a bar.", ""].join("\n");

function writeTheJudgeFile(type) {
  const casesFolder = createTemporaryFolder("case-type-columns-");
  fs.mkdirSync(path.join(casesFolder, "judges"));
  const file = path.join(casesFolder, "judges", "im1-held-out.md");
  fs.writeFileSync(file, createJudgeFile(["| Case | Type | Name |", "|---|---|---|"], [`| \`a-case\` | \`${type}\` | \`a\\|b\` |`]));
  return { casesFolder, file };
}

test("should take the column Type out of a table of a judge file when each of its cells names no scale", () => {
  const { casesFolder, file } = writeTheJudgeFile("generic-abstraction");

  const run = replaceTheTypeLines(casesFolder);

  assert.equal(run.stdout, "1 case file(s): 0 line(s) removed, 0 line(s) changed to a scale, 0 line(s) left, 1 column(s) removed, 0 column(s) left\n");
  assert.equal(fs.readFileSync(file, "utf8"), createJudgeFile(["| Case | Name |", "|---|---|"], ["| `a-case` | `a\\|b` |"]));
});

test("should leave the column Type and exit with one when a cell names a scale", () => {
  const { casesFolder, file } = writeTheJudgeFile("method-scale");
  const textBefore = fs.readFileSync(file, "utf8");

  const run = replaceTheTypeLines(casesFolder);

  assert.equal(run.status, 1);
  assert.equal(fs.readFileSync(file, "utf8"), textBefore);
});
