import test from "node:test";
import assert from "node:assert/strict";
import { createGroupsOfTheLines } from "./textFixture.mjs";

const readItem = line => createGroupsOfTheLines([line])[0].lists[0].items[0];

for (const [title, line, name, wordsAfterTheName] of [
  ["end the name of a numbered item at the second separator", "- Round 2 — Paint the fence: the tenant buys the paint.", "Round 2 — Paint the fence", ["the tenant buys the paint."]],
  ["end the name of an item with a bold number at the second separator", "- **Round 2** — Paint the fence: the tenant buys the paint.", "Round 2 — Paint the fence", ["the tenant buys the paint."]],
  ["keep a numbered item whole when only a title stands after the number", "- Round 2 — Paint the fence", "Round 2 — Paint the fence", []],
  ["keep the sentence after the number of an item apart from its name", "- Round 2: The tenant paints the fence.", "Round 2", ["The tenant paints the fence."]],
]) {
  test(`should ${title}`, () => {
    // when
    const item = readItem(line);

    // then
    assert.equal(item.name, name);
    assert.deepEqual(item.restLines.map(restLine => restLine.text), wordsAfterTheName);
  });
}
