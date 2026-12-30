---
id: 11
type: story
title: "The vocabulary rows of the new words"
parent: epic-thin-slice
covers: [E01-REQ-20]
okrs: []
invariants: [INV-1, INV-7]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: low
---

# The vocabulary rows of the new words

## Description

Each new word of the generic review gets its row in the vocabulary before any shipped file uses it, so no file of the plugin or its evals names a word that has no row. This story comes first because every later story writes shipped files.

## Requirements

- **E01-REQ-20 — Row for each word:** The vocabulary shall hold 1 row for each of these words: abstraction-review, abstraction-guide, Abstraction item, stated part, check record, check id, failure marker, scope narrowing, laminar rule, code convention, design tree, document tree, coverage report and held-out part.
- **E01-REQ-20 — Row for the item kinds:** The vocabulary shall hold 1 row, item kind, whose identifier column lists the 15 forms: document, section, system, service, module, interface, operation, type, field, table, column, state, event, rule and other (D493, AD-3).
- **E01-REQ-20 — Compound form:** IF an item kind word already has a row or a sense in the vocabulary, THEN shipped prose shall write the kind only as a code span after the word kind, such as the kind `rule`, so both senses stay apart (D493, AD-3).

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words), `INV-7` (book only)
- Must not change: the glossary slice of the book and every existing row, except where a ruling of the decisions record says so.
- A row never takes a word that the glossary of the book defines (`.claude/rules/prose.md`, section 4).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-20 | The listed words | 1 row for each, with its identifier form and source | Read of the vocabulary |
| E01-REQ-20 | The 15 item kinds | 1 row, item kind, whose identifier column lists the 15 forms | Read of the row |
| E01-REQ-20 | A kind word with an existing row, such as system, operation or rule | The old row keeps its meaning, and the kind stands as a code span in prose | Read of the 2 rows |

Verify: Read the vocabulary and read that each listed word has 1 row with its identifier form and source, that the row item kind lists the 15 forms, and that each old row keeps its meaning. The rules checks of the vocabulary run in story 10.1 (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, NFR8
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section Consistency conventions, row New words; AD-3
- source — docs/records/decisions.md, D432

## Notes

- Paid runs: none; no check runs in this phase. The run of the rules checks `vocabulary-consistency` and `words` on the rows, and the report of a word with no row, are story 10.1 (D495).
- Decided by D493 (AD-3): the item kinds that already have rows or senses in the vocabulary stay apart by 1 row, item kind, with the 15 forms in its identifier column; no kind gets a prose row of its own. The new words of D492, check id and failure marker, get their rows here too.
- Assumption: the words of the list may grow while the later stories are built; a later story adds its own row before its first shipped use, by the rule of `AGENTS.md`, section Repeated work.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by story 7.17, which writes the vocabulary rows of the smaller engine and marks the words of the old engine retired; the rows written in the first pass stay in the branch as the base (D503).
