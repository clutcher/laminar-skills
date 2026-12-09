import test from "node:test";
import assert from "node:assert/strict";
import { glossaryEntriesOf } from "../../scripts/glossary/GlossaryEntries.mjs";
import { glossaryRulingsOf, mechanismVariantsOf } from "../../scripts/glossary/GlossaryRulings.mjs";

const GLOSSARY = [
  "# Glossary",
  "",
  "## Defined terms",
  "",
  "### complexity -- accidental -- Ch12 S12.5 (definition sentence)",
  "**Canonical definition:** Accidental complexity comes from how the code is written.",
  "",
  "### single level of abstraction (SLAP) -- Ch4 S4.1 (blockquote)",
  "**Canonical definition:** Everything inside an abstraction is a part of what the name describes.",
  "**Invariants:** RETIRED: \"consistent level\" (ch4:12), which named a level by a quality.",
  "",
  "### Laminar Software Design (also: Laminar Design) -- Ch12 Summary (blockquote, canonical)",
  "**Canonical definition:** The design approach of this book.",
  "",
  "### fast path / slow path -- Ch2 S2.2 (book vocabulary)",
  "**Canonical definition:** Recognition runs on the fast path.",
  "",
  "### module (physical) -- Ch6 S6.4 (definition sentence)",
  "**Canonical definition:** A module is a folder inside the source root.",
  "",
  "## Usage and drift guards",
  "",
  "These entries keep ordinary words in the book's sense.",
  "",
  "### six failures -- Ch5 S5.1 (book taxonomy)",
  "**Canonical definition:** incomplete mental model, prediction failure, working memory overload.",
  "",
].join("\n");

test("should read every entry up to the next heading with its headwords as the glossary format splits them", () => {
  // given
  const glossaryText = GLOSSARY;

  // when
  const entries = glossaryEntriesOf(glossaryText);

  // then
  assert.deepEqual(entries.map((entry) => [entry.term, entry.headwords]), [
    ["accidental complexity", ["accidental complexity"]],
    ["single level of abstraction (SLAP)", ["single level of abstraction", "SLAP"]],
    ["Laminar Software Design (also: Laminar Design)", ["Laminar Software Design", "Laminar Design"]],
    ["fast path / slow path", ["fast path", "slow path"]],
    ["module (physical)", ["module"]],
    ["six failures", ["six failures"]],
  ]);
  assert.equal(entries[4].text, "### module (physical) -- Ch6 S6.4 (definition sentence)\n**Canonical definition:** A module is a folder inside the source root.");
});

test("should take the headwords of a heading the format cannot split from the overrides", () => {
  // given
  const glossaryText = "### approach, technique (word reservation) -- book usage (G.23)\n**Canonical definition:** Neither word labels a named term.\n";

  // when
  const entries = glossaryEntriesOf(glossaryText, { "approach, technique (word reservation)": ["approach", "technique"] });

  // then
  assert.deepEqual(entries[0].headwords, ["approach", "technique"]);
});

test("should read the retired wordings, the cognitive failures and the level terms of the glossary", () => {
  // given
  const glossaryText = GLOSSARY;

  // when
  const rulings = glossaryRulingsOf(glossaryText);

  // then
  assert.deepEqual(rulings.retiredWordings, [{ wording: "consistent level", owner: "single level of abstraction (SLAP)" }]);
  assert.deepEqual(rulings.mechanisms, ["incomplete mental model", "prediction failure", "working memory overload"]);
  assert.deepEqual(rulings.levelTerms, ["single level of abstraction"]);
});

test("should spell each cognitive failure with hyphens and in the plural as its wrong forms", () => {
  // given
  const mechanisms = ["prediction failure"];

  // when
  const variants = mechanismVariantsOf(mechanisms);

  // then
  assert.deepEqual(variants.map((variant) => variant.variant), ["prediction-failure", "prediction failures"]);
});
