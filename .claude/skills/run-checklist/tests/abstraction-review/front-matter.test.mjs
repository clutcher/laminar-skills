import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { SAMPLE_SOURCE } from "./documentExtractFixture.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { DocumentOutline } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/DocumentOutline.mjs"));

const TEXT_AFTER_THE_MARKS = Object.freeze(["", "# Shop", "", "The shop sells cheese."]);

const readOutline = lines => new DocumentOutline(".", SAMPLE_SOURCE, lines);

const listLinesOfTheFrontMatter = lines => readOutline(lines).linesLeftOutByTheScript.filter(({ reason }) => reason === "front matter").map(({ place }) => `${place.fromLine}-${place.toLine}`);

test("should read the text between 2 rules when it holds no key", () => {
  // given
  const lines = ["---", "", "# Orders", "", "The Order service writes orders: 1 for each cart.", "", "---", "", "## Billing", "", "The Bill service reads orders."];

  // when
  const outline = readOutline(lines);

  // then
  assert.deepEqual(listLinesOfTheFrontMatter(lines), []);
  assert.deepEqual(outline.sections.map(({ name }) => name), ["Orders", "Billing"]);
  assert.deepEqual(outline.listStatedParts().map(({ place }) => place.fromLine), [3, 5, 9, 11]);
});

test("should leave out the front matter when its first line with content is a key", () => {
  const frontMatters = [
    ["---", "title: Shop", "---"],
    ["---", "# the data of the site", "", "sidebar_position: 2", "tags:", "  - shop", "..."],
    ["---", '"og:title": Shop', "---"],
    ["---", "tags:", "- shop", "---"],
  ];
  for (const frontMatter of frontMatters) {
    assert.deepEqual(listLinesOfTheFrontMatter([...frontMatter, ...TEXT_AFTER_THE_MARKS]), [`1-${frontMatter.length}`], frontMatter[1]);
  }
});
