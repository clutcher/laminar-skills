import test from "node:test";
import assert from "node:assert/strict";
import { EnrichmentsFile } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/file/EnrichmentsFile.mjs";
import { TextsOnTheSides } from "../../../../../plugins/laminar/skills/review/scripts/ask/TextsOnTheSides.mjs";

const createPlace = (fromLine, toLine = fromLine) => ({ source: "OrderReader.java", fromLine, toLine });

const READER = Object.freeze({ id: "reader", scale: "method", name: "readOrder", namePlace: createPlace(5), places: [createPlace(4, 9)], visiblePart: { text: "Order readOrder(String id) {", place: createPlace(5) } });

const createOther = (line, text) => ({ id: "list", scale: "class", name: "OrderList", namePlace: createPlace(20), places: [createPlace(20)], internals: { text, place: createPlace(line) } });

const listTexts = other => new TextsOnTheSides({ version: 5, sources: [], abstractions: [READER, other], decisions: [], changes: [], relations: [], enrichments: new EnrichmentsFile() })
  .listTextsOfTheCalls({ abstractionId: "reader", calls: [] })
  .map(({ text }) => text);

test("should show a text of the record that stands at the line of its name, inside its places", () => {
  // when
  const texts = listTexts(createOther(20, "the list"));

  // then
  assert.deepEqual(texts, ["Order readOrder(String id) {"]);
});

for (const [condition, line, isShown] of [["at the line of its name", 5, true], ["at another line of its places", 7, false]]) {
  test(`should ${isShown ? "show" : "leave out"} a text of another record that names it ${condition}`, () => {
    // given
    const other = createOther(line, "the list calls readOrder for each row");

    // when
    const texts = listTexts(other);

    // then
    assert.equal(texts.includes("the list calls readOrder for each row"), isShown);
  });
}
