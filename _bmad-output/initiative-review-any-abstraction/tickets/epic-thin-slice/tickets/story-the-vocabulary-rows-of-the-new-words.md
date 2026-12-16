---
id: 11
type: story
title: "The vocabulary rows of the new words"
parent: epic-thin-slice
covers: [E01-REQ-20]
okrs: []
invariants: [INV-1, INV-7]
context: [_bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: low
---

# The vocabulary rows of the new words

## Description

Each new word of the generic review gets its row in the vocabulary before any shipped file uses it, so no file of the plugin or its evals names a word that has no row. This story comes first because every later story writes shipped files.

## Requirements

- **E01-REQ-20 — Row for each word:** The vocabulary shall hold 1 row for each of these words: abstraction-review, abstraction-guide, Abstraction item, stated part, check record, check id, scope narrowing, laminar rule, code convention, design tree, document tree, coverage report and held-out part.
- **E01-REQ-20 — Row for each item kind:** The vocabulary shall hold 1 row for each item kind: document, section, system, service, module, interface, operation, type, field, table, column, state, event, rule and other.
- **E01-REQ-20 — Compound form:** IF an item kind word already has a row or a sense in the vocabulary, THEN the new row shall give a compound form that keeps both senses apart.
- **E01-REQ-20 — No unlisted word:** IF a shipped file of the generic review uses a word with no row, THEN the rules check of the vocabulary shall report it.

## Invariants & Boundaries

- Binding invariants: `INV-1` (no client words), `INV-7` (book only)
- Must not change: the glossary slice of the book and every existing row, except where a ruling of the decisions record says so.
- A row never takes a word that the glossary of the book defines (`.claude/rules/prose.md`, section 4).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-20 | The listed words and kinds | 1 row for each, with its identifier form and source | Rules checks `vocabulary-consistency` and `words` of the checklist |
| E01-REQ-20 | A kind word with an existing row, such as system, operation or rule | A compound row, and the old row keeps its meaning | Read of the 2 rows, then `words` |
| E01-REQ-20 | A shipped file with a word that has no row | The check reports the word | Rules check on a copy of the file in a scratch folder outside the tree |

Verify: Run `node .claude/skills/run-checklist/scripts/checklist.mjs` and read that the checks `vocabulary-consistency` and `words` report nothing on the new rows.

## References

- parent — _bmad-output/initiative-review-any-abstraction/tickets/epic-thin-slice/epic-thin-slice.md, section Requirements
- prd — _bmad-output/initiative-review-any-abstraction/prd-review-any-abstraction.md, NFR8
- architecture — _bmad-output/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section Consistency conventions, row New words; AD-3
- source — docs/records/decisions.md, D473

## Notes

- Paid runs: none.
- Open question: the item kinds system, operation, rule, document, module, interface and event already have rows or senses in the vocabulary; the builder fixes the compound form of each by `.claude/rules/prose.md`, section 5, and records it.
- Assumption: the words of the list may grow while the later stories are built; a later story adds its own row before its first shipped use, by the rule of `AGENTS.md`, section Repeated work.
