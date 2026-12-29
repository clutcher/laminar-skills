import test from "node:test";
import assert from "node:assert/strict";
import { findEnclosingIdOf, readTheMuseum } from "./museumFixture.mjs";

const KEEPER_HOLDS_THE_LENS = "The keeper holds the lens in the evening.";

const LINES = Object.freeze([
  "# Lighthouse museum",
  "",
  "## People",
  "",
  KEEPER_HOLDS_THE_LENS,
  "",
  "## Exhibits",
  "",
  "- **Lens:** bundles the light.",
  "  - **Frame:** carries the glass.",
]);

const NAMES = [["keeper", 5], ["lens", 5]];

for (const relation of ["holds", "owns"]) {
  test(`should keep an item under the heading of its list when a sentence says that another thing ${relation} it`, () => {
    // given
    const relations = [{ sentence: KEEPER_HOLDS_THE_LENS, from: "keeper", relation, to: "lens" }];

    // when
    const { abstractionsFile } = readTheMuseum(LINES, { names: NAMES, relations });

    // then
    assert.equal(findEnclosingIdOf(abstractionsFile, "design:/lens"), "document:/exhibits");
  });
}

test("should keep a nested item under the item above it", () => {
  // when
  const { abstractionsFile } = readTheMuseum(LINES);

  // then
  assert.equal(findEnclosingIdOf(abstractionsFile, "design:/lens/frame"), "design:/lens");
});
