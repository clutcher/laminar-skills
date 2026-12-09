import test from "node:test";
import assert from "node:assert/strict";
import { glossaryEntriesOf } from "../../run-checklist/scripts/glossary/GlossaryEntries.mjs";
import { glossaryRulingsOf } from "../../run-checklist/scripts/glossary/GlossaryRulings.mjs";
import { SLICE_HEADER, getSliceBodyText } from "../../run-checklist/scripts/glossary/SliceEntries.mjs";

const GLOSSARY_TEXT = [
  "# Glossary",
  "",
  "### abstraction -- Ch3 S3.1 (blockquote)",
  "**Canonical definition:** An abstraction is a simplified representation (ch3:12).",
  "**Invariants:** Quality belongs to it, never to a level. RETIRED: \"well-defined abstraction levels\", \"better abstraction levels\". Source: `notes/a.md`.",
  "**Reasoning:** A long editorial note that never enters the slice.",
  "",
  "### complexity -- accidental -- Ch2 S2.1 (blockquote)",
  "**Canonical definition:** [TO CURATE]",
  "",
  "### System 1 -- Ch5 S5.2 (research)",
  "**Canonical definition:** RETIRED FROM THE MANUSCRIPT, so none.",
  "**Invariants:** RETIRED wording \"system 1 thinking\" stays out.",
  "",
  "### levels of accessibility -- Ch2 S2.3 (definition sentence)",
  "**Canonical definition:** [TO CURATE]",
  "",
].join("\n");

test("should write per used entry only the term, the definition where it is curated and the retired wordings, and keep the retired wordings of the entries left out", () => {
  const entries = glossaryEntriesOf(GLOSSARY_TEXT);

  const body = getSliceBodyText(entries, entries.filter((entry) => ["abstraction", "levels of accessibility"].includes(entry.term)));

  assert.equal(body, [
    "### abstraction",
    "**Canonical definition:** An abstraction is a simplified representation.",
    "**Retired:** \"well-defined abstraction levels\", \"better abstraction levels\"",
    "",
    "## Terms of the book with no published definition yet",
    "- levels of accessibility",
    "",
    "## Retired wordings of entries outside the slice",
    "**Retired:** \"system 1\", \"system 1 thinking\"",
  ].join("\n"));
});

test("should give the word checks the same retired wordings from the slice as from the full glossary", () => {
  const entries = glossaryEntriesOf(GLOSSARY_TEXT);
  const sliceText = `${SLICE_HEADER.join("\n")}\n\n${getSliceBodyText(entries, entries)}\n`;

  const fromBook = glossaryRulingsOf(GLOSSARY_TEXT);
  const fromSlice = glossaryRulingsOf(sliceText);

  assert.deepEqual(fromSlice.retiredWordings.map((retired) => retired.wording).sort(), fromBook.retiredWordings.map((retired) => retired.wording).sort());
  assert.deepEqual(fromSlice.levelTerms.sort(), fromBook.levelTerms.sort());
});
