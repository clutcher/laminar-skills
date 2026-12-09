import test from "node:test";
import assert from "node:assert/strict";
import { getDefinitionOf } from "../../run-checklist/scripts/glossary/BookSourceReferences.mjs";

test("should drop a sentence that names a decision id or a backticked path and keep the others", () => {
  const text = "Use it for the whole. Decision: D-65 in `rules/decisions.md`. Never use it bare.";

  assert.equal(getDefinitionOf(text), "Use it for the whole. Never use it bare.");
});

test("should drop a parenthetical that holds a manuscript anchor and the anchor itself", () => {
  const text = "High-quality code is simple (Ch1:120 short form). Full form (Ch1:116): \"simple and correct\". Never mutate (ch8:67, ch8:69).";

  assert.equal(getDefinitionOf(text), "High-quality code is simple. Full form: \"simple and correct\".");
});

test("should drop a citation key and a sentence that names a chapter or a date", () => {
  const text = "Items fade within seconds [Cow01, RSC14]. Ch3 S3.1 defines it. It was deleted on 2026-08-23.";

  assert.equal(getDefinitionOf(text), "Items fade within seconds.");
});

test("should return nothing for a placeholder, a retired entry or a sentence that is all outside reference", () => {
  assert.equal(getDefinitionOf("[TO CURATE]"), null);
  assert.equal(getDefinitionOf("[TO CURATE -- PROPOSED 2026-08-24] A definition."), null);
  assert.equal(getDefinitionOf("RETIRED FROM THE MANUSCRIPT, so none."), null);
  assert.equal(getDefinitionOf("Source: `blog/a.md`."), null);
  assert.equal(getDefinitionOf(""), null);
});

test("should strip link markup and emphasis, lower shouting, drop editorial sentences and keep 2 sentences", () => {
  const text = "A **LABEL** for [[open construct]] FOR THE READER OF THE CODE. The author judged it plain. It was renamed. See the manuscript. Second sentence. Third sentence.";

  assert.equal(getDefinitionOf(text), "A label for open construct for the reader of the code. Second sentence.");
});

test("should keep a sentence about an entry boundary", () => {
  assert.equal(getDefinitionOf("An entry boundary checks input."), "An entry boundary checks input.");
});
