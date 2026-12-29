import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { readTheMuseum } from "./museumFixture.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { DocumentOutline } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/DocumentOutline.mjs"));
const { PartForm } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/StatedParts.mjs"));

const HEADINGS_OF_THE_BAKERY = ["", "## Baking of a loaf", "", "The oven bakes a loaf.", "", "## Price & tax", "", "A loaf costs 4 euros."];

const createBakeryLines = (items, headings = HEADINGS_OF_THE_BAKERY) => ["# Bakery", "", ...items, ...headings];

const countListItems = lines => new DocumentOutline(".", "design.md", lines).listStatedParts().filter(part => part.form === PartForm.LIST_ITEM).length;

const LINKS_TO_THE_HEADINGS = ["- [Baking of a loaf](#baking-of-a-loaf): heat, time, open points", "- [Price & tax](#price--tax)"];

test("should name nothing from a list when each item links to a heading of the document", () => {
  // given
  const lines = createBakeryLines(LINKS_TO_THE_HEADINGS);

  // when
  const { abstractionsFile } = readTheMuseum(lines);

  // then
  assert.deepEqual(abstractionsFile.abstractions.map(abstraction => abstraction.name), ["Bakery", "Baking of a loaf", "Price & tax"]);
});

test("should list the lines of a table of contents as left out with the reason", () => {
  // given
  const lines = createBakeryLines(LINKS_TO_THE_HEADINGS);

  // when
  const { linesLeftOutByTheScript } = new DocumentOutline(".", "design.md", lines);

  // then
  assert.deepEqual(linesLeftOutByTheScript.map(({ reason, place }) => [reason, place.fromLine, place.toLine]), [["table of contents", 3, 4]]);
});

test("should leave out the link to the second of 2 headings with the same text", () => {
  // given
  const lines = createBakeryLines(["- [Oven](#oven)", "- [Oven](#oven-1)"], ["", "## Oven", "", "It bakes.", "", "## Oven", "", "It cools."]);

  // when
  const itemCount = countListItems(lines);

  // then
  assert.equal(itemCount, 0);
});

for (const [condition, item] of [
  ["1 item is no link", "- The baker starts at 4."],
  ["1 item links to no heading of the document", "- [Shop hours](#shop-hours)"],
  ["1 item links to another document", "- [Baking of a loaf](other.md#baking-of-a-loaf)"],
  ["the words of 1 item go on after the link", "- [Price & tax](#price--tax) decides what a loaf costs."],
]) {
  test(`should keep the whole list when ${condition}`, () => {
    // given
    const lines = createBakeryLines([LINKS_TO_THE_HEADINGS[0], item]);

    // when
    const itemCount = countListItems(lines);

    // then
    assert.equal(itemCount, 2);
  });
}
