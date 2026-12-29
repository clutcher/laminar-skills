import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { SAMPLE_SOURCE } from "./documentExtractFixture.mjs";
import { RESULTS_FOLDER } from "./resultsFixture.mjs";
import { createGroupsOfTheLines } from "./textFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { DocumentOutline } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/DocumentOutline.mjs"));
const { readSourceLines } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/StatedParts.mjs"));
const { readSourceTextByPathMap } = await import(path.join(RESULTS_FOLDER, "../run-files/sources/SourceTexts.mjs"));

const createOutline = lines => new DocumentOutline(".", SAMPLE_SOURCE, lines);

const formatPart = part => `${part.form} ${part.place.fromLine}-${part.place.toLine}`;

function writeSourceWithAByteOrderMark() {
  const folder = createTemporaryFolder("abstraction-review-source-");
  fs.writeFileSync(path.join(folder, SAMPLE_SOURCE), "\uFEFF# Shop\r\n\r\nText.\r\n");
  return folder;
}

test("should read a table without outer pipes as table rows", () => {
  // given
  const outline = createOutline(["The services:", "Service | Owns", "---|---", "Order service | orders", "", "End."]);

  // then
  assert.deepEqual(outline.listStatedParts().map(formatPart), ["paragraph 1-1", "table row 2-2", "table row 4-4", "paragraph 6-6"]);
});

test("should read a line with an underline as a heading", () => {
  // given
  const outline = createOutline(["Shop", "====", "", "Orders", "------", "Text."]);

  // then
  assert.deepEqual(outline.listStatedParts().map(formatPart), ["heading 1-1", "heading 4-4", "paragraph 6-6"]);
  assert.deepEqual(outline.sections.map(section => section.name), ["Shop", "Orders"]);
});

test("should leave the byte order mark out of the lines of a source", () => {
  // given
  const folder = writeSourceWithAByteOrderMark();

  // when
  const lines = readSourceLines(path.join(folder, SAMPLE_SOURCE));
  const sourceTextByPathMap = readSourceTextByPathMap(folder, { sourceRoot: folder, sources: [{ path: SAMPLE_SOURCE }] });

  // then
  assert.equal(lines[0], "# Shop");
  assert.equal(sourceTextByPathMap.get(SAMPLE_SOURCE)[0], "# Shop\r");
});

test("should end no sentence after No. or Fig. before a number", () => {
  // when
  const [group] = createGroupsOfTheLines(["The van takes parcel No. 5 and Fig. 3 shows it."]);

  // then
  assert.equal(group.paragraphSentences.length, 1);
});

test("should leave the rule of the heading out of the text questions when its paragraph holds 2 rules", () => {
  // given
  const lines = ["# Shop", "", "## Rules", "", "Rule: a box holds 12 cheeses.", "Rule: a van holds 9 boxes."];

  // when
  const [group] = createGroupsOfTheLines(lines);

  // then
  assert.deepEqual(group.paragraphSentences.map(sentence => sentence.fromLine), [6]);
});
